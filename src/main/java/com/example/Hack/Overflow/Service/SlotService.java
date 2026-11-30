package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Response.SlotDto;

import java.time.LocalDate;
import java.util.List;

public interface SlotService {
    int MAX_DAYS_AHEAD = 60;

    List<SlotDto> freeSlots(Long doctorId, LocalDate date);
}
