package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Request.ReviewRequest;
import com.example.Hack.Overflow.Response.DoctorReviewsResponse;
import com.example.Hack.Overflow.Response.ReviewDto;
import com.example.Hack.Overflow.Response.ReviewEligibility;
import com.example.Hack.Overflow.Response.ReviewSummary;

import java.util.List;

public interface ReviewService {
    // Returns the saved review; created[0] is set to true when a new review was created
    ReviewDto submitReview(ReviewRequest request, String jwt, boolean[] created);

    DoctorReviewsResponse getDoctorReviews(Long doctorId);

    ReviewEligibility getEligibility(Long doctorId, String jwt);

    List<ReviewSummary> getSummaries();
}
