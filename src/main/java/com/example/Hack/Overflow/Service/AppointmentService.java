package com.example.Hack.Overflow.Service;

import com.example.Hack.Overflow.Model.Appointment;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentService{

    Appointment book(Long slotId);
  void Cancel(Long id);
    List<Appointment> getAppointmentByPatientandDoctor(Long patientId,Long DoctorId);

    List<Appointment> getAppointmentByPatient(Long PatientId);
    List<Appointment> getAppointmentByDoctor(Long DoctorId);
  List<Appointment> getPendingAppointment(String email);
  List<Appointment> CompletedAppointment(String email);
  void CompleteThisAppointment(Appointment appoint);

  Appointment getById(long id);
}
