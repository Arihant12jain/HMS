package com.example.Hack.Overflow.Controller;

import com.example.Hack.Overflow.Model.Clinic;
import com.example.Hack.Overflow.Model.TimeSlot;
import com.example.Hack.Overflow.Response.SlotDto;
import com.example.Hack.Overflow.Service.ClinicService;
import com.example.Hack.Overflow.Service.SlotService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

import static org.springframework.http.ResponseEntity.ok;

@RestController
@RequestMapping("/api/clinic")
public class ClinicController {

    @Autowired
    private ClinicService clinicService;
    @Autowired
    private SlotService slotService;


    @PostMapping("/create")
    public ResponseEntity<Clinic> createClinic(@RequestBody Clinic clinic,
                                               @RequestHeader("Authorization") String jwtToken) {

        Clinic created = clinicService.createCLinic(clinic, jwtToken); // Remove "Bearer "
        return ok(created);
    }


    @GetMapping("/{doctorId}/slots")
    public ResponseEntity<List<SlotDto>> getAvailableSlots(@PathVariable Long doctorId,
                                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                                            @RequestParam(required = false) Integer slotMinutes) {
        List<SlotDto> slots = slotService.freeSlots(doctorId, date);
        return ok(slots);
    }

    // Search doctors/clinics by category (speciality), clinic name, or a disease/symptom keyword
    @GetMapping("/search")
    public ResponseEntity<List<Clinic>> searchClinics(@RequestParam("query") String query) {
        return ok(clinicService.searchClinics(query));
    }
    @PutMapping("/update")
    public ResponseEntity<Clinic> updateClinic(@RequestBody Clinic clinic,
                                               @RequestHeader("Authorization") String jwtToken){
        try {
            return ResponseEntity.ok(clinicService.updateClinic(clinic, jwtToken));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).build();
        }
    }

    @GetMapping("/getnearest/{latitude}/{longitude}/{radius}")
    public ResponseEntity<List<Clinic>> getnearest(@PathVariable double latitude,@PathVariable double longitude,@PathVariable double radius){
        List<Clinic>ss=clinicService.findNearestClinics(latitude,longitude,radius);
        return ok(ss);
    }
    @GetMapping("/findall")
    public ResponseEntity<List<Clinic>> findallClinic(){
        List<Clinic>ss=clinicService.findAll();
        return ok(ss);
    }
    @GetMapping("/doctorId/{id}")
    public Clinic findClinicByDoctor(@PathVariable long id)
    {
        Clinic clinic=clinicService.findByDoctorId(id);
        return clinic;

    }
@DeleteMapping("/delete")
    public void remove(){
        clinicService.removeIfAdressNull();
}
}
