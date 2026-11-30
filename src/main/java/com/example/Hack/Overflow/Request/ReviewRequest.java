package com.example.Hack.Overflow.Request;

import lombok.Data;

@Data
public class ReviewRequest {
    private Long doctorId;
    private Integer rating;
    private String comment;
}
