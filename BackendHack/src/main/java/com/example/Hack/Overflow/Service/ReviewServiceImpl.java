package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Model.Review;
import com.example.Hack.Overflow.Model.USER_ROLE;
import com.example.Hack.Overflow.Model.User;
import com.example.Hack.Overflow.Repo.Appointmentrepo;
import com.example.Hack.Overflow.Repo.ReviewRepository;
import com.example.Hack.Overflow.Repo.UserRepository;
import com.example.Hack.Overflow.Request.ReviewRequest;
import com.example.Hack.Overflow.Response.DoctorReviewsResponse;
import com.example.Hack.Overflow.Response.ReviewDto;
import com.example.Hack.Overflow.Response.ReviewEligibility;
import com.example.Hack.Overflow.Response.ReviewSummary;
import com.example.Hack.Overflow.config.JwtProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReviewServiceImpl implements ReviewService {
    @Autowired
    private JwtProvider jwtProvider;
    @Autowired
    private UserRepository userrepo;
    @Autowired
    private ReviewRepository reviewrepo;
    @Autowired
    private Appointmentrepo appointrepo;

    private User resolveCaller(String jwt) {
        User user;
        try {
            user = userrepo.findByEmail(jwtProvider.getEmailFromJwtToken(jwt));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return user;
    }

    private User findDoctor(Long doctorId) {
        if (doctorId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        User doctor = userrepo.findById(doctorId).orElse(null);
        if (doctor == null || doctor.getRole() != USER_ROLE.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return doctor;
    }

    private boolean hasCompletedAppointment(Long patientId, Long doctorId) {
        return appointrepo.findByPatient_IdAndDoctor_Id(patientId, doctorId)
                .stream().anyMatch(a -> !a.isStatus());
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static ReviewDto toDto(Review r) {
        return new ReviewDto(r.getId(), r.getRating(), r.getComment(), r.getCreatedAt(),
                r.getPatient().getFullName(), r.getPatient().getImageUrl());
    }

    @Override
    public ReviewDto submitReview(ReviewRequest request, String jwt, boolean[] created) {
        User caller = resolveCaller(jwt);
        if (caller.getRole() != USER_ROLE.PATIENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if (request == null || request.getDoctorId() == null || request.getRating() == null
                || request.getRating() < 1 || request.getRating() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        String comment = request.getComment() == null ? null : request.getComment().trim();
        if (comment != null && comment.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (comment != null && comment.isEmpty()) {
            comment = null;
        }
        User doctor = findDoctor(request.getDoctorId());
        if (!hasCompletedAppointment(caller.getId(), doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        LocalDateTime now = LocalDateTime.now();
        Review review = reviewrepo.findByDoctorAndPatient(doctor.getId(), caller.getId());
        if (review == null) {
            review = new Review();
            review.setDoctor(doctor);
            review.setPatient(caller);
            review.setCreatedAt(now);
            created[0] = true;
        } else {
            created[0] = false;
        }
        review.setRating(request.getRating());
        review.setComment(comment);
        review.setUpdatedAt(now);
        return toDto(reviewrepo.save(review));
    }

    @Override
    public DoctorReviewsResponse getDoctorReviews(Long doctorId) {
        findDoctor(doctorId);
        List<Review> reviews = reviewrepo.findForDoctorNewestFirst(doctorId);
        List<ReviewDto> dtos = new ArrayList<>();
        double sum = 0;
        for (Review r : reviews) {
            dtos.add(toDto(r));
            sum += r.getRating();
        }
        double avg = reviews.isEmpty() ? 0 : round1(sum / reviews.size());
        return new DoctorReviewsResponse(avg, reviews.size(), dtos);
    }

    @Override
    public ReviewEligibility getEligibility(Long doctorId, String jwt) {
        User caller = resolveCaller(jwt);
        User doctor = findDoctor(doctorId);
        if (caller.getRole() != USER_ROLE.PATIENT) {
            return new ReviewEligibility(false, "NOT_PATIENT", null);
        }
        Review existing = reviewrepo.findByDoctorAndPatient(doctor.getId(), caller.getId());
        ReviewDto dto = existing == null ? null : toDto(existing);
        if (!hasCompletedAppointment(caller.getId(), doctor.getId())) {
            return new ReviewEligibility(false, "NO_COMPLETED_APPOINTMENT", dto);
        }
        return new ReviewEligibility(true, null, dto);
    }

    @Override
    public List<ReviewSummary> getSummaries() {
        List<ReviewSummary> out = new ArrayList<>();
        for (Object[] row : reviewrepo.findSummaries()) {
            out.add(new ReviewSummary(((Number) row[0]).longValue(),
                    round1(((Number) row[1]).doubleValue()), ((Number) row[2]).intValue()));
        }
        return out;
    }
}
