package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Model.Appointment;
import com.example.Hack.Overflow.Model.TimeSlot;
import com.example.Hack.Overflow.Model.USER_ROLE;
import com.example.Hack.Overflow.Model.User;
import com.example.Hack.Overflow.Repo.Appointmentrepo;
import com.example.Hack.Overflow.Repo.UserRepository;
import com.example.Hack.Overflow.Model.Slot;
import com.example.Hack.Overflow.Model.SlotStatus;
import com.example.Hack.Overflow.Repo.ClinicRepository;
import com.example.Hack.Overflow.Repo.SlotRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
@Transactional
@Service
public class AppointmentServiceImplementation implements AppointmentService {
    @Autowired
    private Appointmentrepo appointrepo;
    @Autowired
    private UserRepository userrepo;
    @Autowired
    private SlotRepository slotRepo;
    @Autowired
    private ClinicRepository clinicRepo;

    // ---- Authorization helpers (the JWT filter stores the user's email as the principal name) ----

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = auth == null ? null : userrepo.findByEmail(auth.getName());
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return user;
    }

    private boolean isParticipant(User user, Appointment a) {
        return (a.getPatient() != null && user.getId().equals(a.getPatient().getId()))
                || (a.getDoctor() != null && user.getId().equals(a.getDoctor().getId()));
    }

    private void requireSelf(User current, Long id) {
        if (!current.getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own appointments");
        }
    }

    @Override
    public Appointment book(Long slotId) {
        User caller = currentUser();
        if (caller.getRole() != USER_ROLE.PATIENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only patients can book appointments");
        }
        if (slotId == null) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "slotId is required");
        }
        Slot slot = slotRepo.findById(slotId).orElse(null);
        if (slot == null || slot.getDoctor() == null || slot.getDoctor().getRole() != USER_ROLE.DOCTOR
                || clinicRepo.getClinicByDoctorId(slot.getDoctor().getId()) == null) {
            throw new BookingException(HttpStatus.NOT_FOUND, "SLOT_NOT_FOUND", "This slot does not exist");
        }
        LocalDateTime now = LocalDateTime.now();
        if (!slot.getStartTime().isAfter(now)) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "SLOT_IN_PAST", "This slot is in the past");
        }
        if (slot.getStartTime().isAfter(now.plusDays(SlotService.MAX_DAYS_AHEAD))) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "OUTSIDE_BOOKING_WINDOW",
                    "Slots can only be booked up to " + SlotService.MAX_DAYS_AHEAD + " days ahead");
        }
        if (slot.getStatus() != SlotStatus.FREE) {
            throw new BookingException(HttpStatus.CONFLICT, "SLOT_TAKEN", "This slot has just been booked by someone else");
        }
        if (appointrepo.existsPatientOverlap(caller.getId(), slot.getEndTime(), slot.getStartTime())) {
            throw new BookingException(HttpStatus.CONFLICT, "PATIENT_BUSY",
                    "You already have an appointment at this time");
        }
        // Atomic compare-and-set: exactly one concurrent caller gets 1
        if (slotRepo.claim(slotId, now, SlotStatus.BOOKED, SlotStatus.FREE) != 1) {
            throw new BookingException(HttpStatus.CONFLICT, "SLOT_TAKEN", "This slot has just been booked by someone else");
        }
        Appointment appoint = new Appointment();
        appoint.setPatient(caller);
        appoint.setDoctor(slot.getDoctor());
        appoint.setStartTime(slot.getStartTime());
        appoint.setEndTime(slot.getEndTime());
        appoint.setSlot(slot);
        appoint.setStatus(true);
        try {
            return appointrepo.saveAndFlush(appoint);
        } catch (DataIntegrityViolationException ex) {
            throw new BookingException(HttpStatus.CONFLICT, "SLOT_TAKEN", "This slot has just been booked by someone else");
        }
    }

    @Override
    public void Cancel(Long id) {
        Appointment appointment = getById(id);
        User current = currentUser();
        if (!isParticipant(current, appointment)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own appointments");
        }
        if (!appointment.isStatus()) {
            throw new BookingException(HttpStatus.CONFLICT, "NOT_CANCELLABLE", "Completed appointments cannot be cancelled");
        }
        boolean isPatient = appointment.getPatient() != null && current.getId().equals(appointment.getPatient().getId());
        if (isPatient && !appointment.getStartTime().isAfter(LocalDateTime.now())) {
            throw new BookingException(HttpStatus.CONFLICT, "TOO_LATE", "This appointment has already started");
        }
        Slot slot = appointment.getSlot();
        if (slot != null) {
            slotRepo.release(slot.getId(), SlotStatus.BOOKED, SlotStatus.FREE);
        }
        appointrepo.delete(appointment);
    }

    @Override
    public List<Appointment> getAppointmentByPatientandDoctor(Long patientId, Long DoctorId) {
        User current = currentUser();
        if (!current.getId().equals(patientId) && !current.getId().equals(DoctorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own appointments");
        }
        List<Appointment> ss = appointrepo.findByPatient_IdAndDoctor_Id(patientId, DoctorId);
        return ss;
    }


    @Override
    public List<Appointment> getAppointmentByPatient(Long patientId) {
        requireSelf(currentUser(), patientId);
        List<Appointment> ss = appointrepo.findByPatient_Id(patientId);
        return ss;
    }

    @Override
    public List<Appointment> getAppointmentByDoctor(Long doctorId) {
        requireSelf(currentUser(), doctorId);
        List<Appointment> ss = appointrepo.findByDoctor_Id(doctorId);
        return ss;
    }

    // Appointments belonging to the logged-in user: as doctor if role is DOCTOR, otherwise as patient
    private List<Appointment> getAppointmentsForUser(String email) {
        User user = userrepo.findByEmail(email);
        if (user == null) {
            throw new RuntimeException("User not found with email: " + email);
        }
        if (user.getRole() == USER_ROLE.DOCTOR) {
            return appointrepo.findByDoctor_Id(user.getId());
        }
        return appointrepo.findByPatient_Id(user.getId());
    }

  @Override
    public List<Appointment> getPendingAppointment(String email) {
        List<Appointment> ss = getAppointmentsForUser(email);
        List<Appointment> pendng = new ArrayList<>();
        for (Appointment s : ss) {
            if (s.isStatus()) {
                pendng.add(s);
            }
        }
        return pendng;
    }

   @Override
    public void CompleteThisAppointment(Appointment appoint) {
        // Only the doctor of this appointment may complete it
        User current = currentUser();
        if (appoint.getDoctor() == null || !current.getId().equals(appoint.getDoctor().getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only complete your own appointments");
        }
        // Mark as completed (false = completed). Idempotent: calling twice no longer flips it back to pending.
        appoint.setStatus(false);
        appointrepo.save(appoint);
    }

    @Override
    public Appointment getById(long id) {
        return appointrepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found: " + id));
    }


  @Override
    public List<Appointment> CompletedAppointment(String email) {

        List<Appointment> ss = getAppointmentsForUser(email);
        List<Appointment> completed = new ArrayList<>();
        for (Appointment s : ss) {
            System.out.println(s.isStatus());
            if (!s.isStatus()) {
                completed.add(s);
            }
        }
        return completed;
    }

    public List<TimeSlot> findDoctorConflicts(Long doctorId, LocalDateTime newStart, LocalDateTime newEnd) {

        return appointrepo.findByDoctor_IdAndStartTimeBetween(doctorId, newStart, newEnd);
    }

}