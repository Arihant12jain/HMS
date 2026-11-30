package com.example.Hack.Overflow.Response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DoctorReviewsResponse {
    private double average;
    private int count;
    private List<ReviewDto> reviews;
}
