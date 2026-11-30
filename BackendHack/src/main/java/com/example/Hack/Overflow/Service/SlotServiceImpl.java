package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Model.Clinic;
import com.example.Hack.Overflow.Model.Slot;
import com.example.Hack.Overflow.Model.SlotStatus;
import com.example.Hack.Overflow.Model.USER_ROLE;
import com.example.Hack.Overflow.Model.User;
import com.example.Hack.Overflow.Repo.Appointmentrepo;
import com.example.Hack.Overflow.Repo.ClinicRepository;
import com.example.Hack.Overflow.Repo.SlotRepository;
import com.example.Hack.Overflow.Repo.UserRepository;
import com.example.Hack.Overflow.Response.SlotDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class SlotServiceImpl implements SlotService {
    @Autowired
    private SlotRepository slotRepo;
    @Autowired
    private UserRepository userRepo;
    @Autowired
    private ClinicRepository clinicRepo;
    @Autowired
    private Appointmentrepo appointRepo;

    @Override
    public List<SlotDto> freeSlots(Long doctorId, LocalDate date) {
        User doctor = doctorId == null ? null : userRepo.findById(doctorId).orElse(null);
        if (doctor == null || doctor.getRole() != USER_ROLE.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found");
        }
        Clinic clinic = clinicRepo.getClinicByDoctorId(doctorId);
        if (clinic == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic not found");
        }
        LocalDate today = LocalDate.now();
        if (date == null || date.isBefore(today) || date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            return new ArrayList<>();
        }

        LocalTime open;
        LocalTime close;
        try {
            open = LocalTime.parse(clinic.getOpening());
            close = LocalTime.parse(clinic.getClosing());
        } catch (Exception e) {
            return new ArrayList<>();
        }
        Duration len = clinic.getSlotLength();
        if (len == null || len.isZero() || len.isNegative()) {
            return new ArrayList<>();
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime dayStart = LocalDateTime.of(date, open);
        LocalDateTime dayEnd = LocalDateTime.of(date, close);
        // Existing slots that could overlap the day's grid
        List<Slot> existing = slotRepo.findInRange(doctorId, dayStart.minus(len), dayEnd);

        for (LocalDateTime s = dayStart; !s.plus(len).isAfter(dayEnd); s = s.plus(len)) {
            LocalDateTime e = s.plus(len);
            if (!s.isAfter(now)) {
                continue;
            }
            boolean skip = false;
            for (Slot ex : existing) {
                if (!ex.getStartTime().equals(s) && ex.getStartTime().isBefore(e) && ex.getEndTime().isAfter(s)) {
                    skip = true;
                    break;
                }
            }
            if (skip || appointRepo.existsByDoctor_IdAndStartTimeLessThanAndEndTimeGreaterThan(doctorId, e, s)) {
                continue;
            }
            slotRepo.insertIfAbsent(doctorId, s, e);
        }

        List<SlotDto> out = new ArrayList<>();
        for (Slot s : slotRepo.findFree(doctorId, dayStart, dayEnd, now, SlotStatus.FREE)) {
            out.add(new SlotDto(s.getId(), s.getStartTime(), s.getEndTime()));
        }
        return out;
    }
}
