package com.smarttask.validation;

import com.smarttask.model.Task;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

public class InputValidator {

    public ValidationResult validate(Task task) {
        List<String> errors = new ArrayList<>();
        if (task == null) {
            return ValidationResult.fail(List.of("Task cannot be null."));
        }
        if (task.getTitle() == null || task.getTitle().isBlank()) {
            errors.add("Title is required.");
        }
        if (task.getImportance() < 1 || task.getImportance() > 5) {
            errors.add("Importance must be between 1 and 5.");
        }
        if (Double.isNaN(task.getEffortHours()) || task.getEffortHours() < 0) {
            errors.add("Effort hours must be 0 or greater.");
        }
        return errors.isEmpty() ? ValidationResult.ok() : ValidationResult.fail(errors);
    }

    public ValidationResult validateDeadline(String deadline) {
        if (deadline == null || deadline.isBlank()) {
            return ValidationResult.ok();
        }
        try {
            LocalDate.parse(deadline.trim());
            return ValidationResult.ok();
        } catch (DateTimeParseException e) {
            return ValidationResult.fail(List.of("Deadline must be a valid date (YYYY-MM-DD)."));
        }
    }

    public ValidationResult validateAvailableHours(double hours) {
        if (Double.isNaN(hours) || hours < 0) {
            return ValidationResult.fail(List.of("Available hours must be 0 or greater."));
        }
        return ValidationResult.ok();
    }
}
