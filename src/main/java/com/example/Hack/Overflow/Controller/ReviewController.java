package com.example.Hack.Overflow.Controller;

import com.example.Hack.Overflow.Request.ReviewRequest;
import com.example.Hack.Overflow.Response.DoctorReviewsResponse;
import com.example.Hack.Overflow.Response.ReviewDto;
import com.example.Hack.Overflow.Response.ReviewEligibility;
import com.example.Hack.Overflow.Response.ReviewSummary;
import com.example.Hack.Overflow.Service.ReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    @PostMapping
    public ResponseEntity<ReviewDto> submitReview(@RequestBody ReviewRequest request,
                                                  @RequestHeader("Authorization") String jwtToken) {
        try {
            boolean[] created = new boolean[1];
            ReviewDto dto = reviewService.submitReview(request, jwtToken, created);
            return ResponseEntity.status(created[0] ? HttpStatus.CREATED : HttpStatus.OK).body(dto);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).build();
        }
    }

//    @GetMapping("/doctor/{doctorId}")
//    public ResponseEntity<DoctorReviewsResponse> getDoctorReviews(@PathVariable Long doctorId) {
//        try {
//            return ResponseEntity.ok(reviewService.getDoctorReviews(doctorId));
//        } catch (ResponseStatusException e) {
//            return ResponseEntity.status(e.getStatusCode()).build();
//        }
//    }
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<?> getDoctorReviews(@PathVariable Long doctorId){
        try{
            DoctorReviewsResponse reviews=reviewService.getDoctorReviews(doctorId);
            return new ResponseEntity<>(reviews,HttpStatus.OK);
        }
        catch(Exception e){
            return new ResponseEntity<>("Unable to fetch reviews",HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping("/doctor/{doctorId}/eligibility")
    public ResponseEntity<ReviewEligibility> getEligibility(@PathVariable Long doctorId,
                                                            @RequestHeader("Authorization") String jwtToken) {
        try {
            return ResponseEntity.ok(reviewService.getEligibility(doctorId, jwtToken));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).build();
        }
    }

    @GetMapping("/summaries")
    public ResponseEntity<List<ReviewSummary>> getSummaries() {
        return ResponseEntity.ok(reviewService.getSummaries());
    }
}
