package com.example.Hack.Overflow.Response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewEligibility {
    private boolean canReview;
    private String reason;
    private ReviewDto review;
}
