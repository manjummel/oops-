package com.smarttask.validation;

import com.smarttask.model.Task;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.*;

class InputValidatorTest {
    private final InputValidator validator = new InputValidator();

    private Task validTask() {
        Task task = new Task();
        task.setTitle("Finish SQL exercises");
        task.setImportance(4);
        task.setEffortHours(2.0);
        task.setDeadline(LocalDate.of(2026, 12, 10));
        return task;
    }

    @Test
    void validTaskPasses() {
        assertTrue(validator.validate(validTask()).isValid());
    }

    @Test
    void blankTitleFails() {
        Task task = validTask();
        task.setTitle("   ");
        assertFalse(validator.validate(task).isValid());
    }

    @Test
    void invalidImportanceFails() {
        Task task = validTask();
        task.setImportance(6);
        assertFalse(validator.validate(task).isValid());
    }

    @Test
    void negativeEffortFails() {
        Task task = validTask();
        task.setEffortHours(-1);
        assertFalse(validator.validate(task).isValid());
    }

    @Test
    void deadlineValidationChecksFormat() {
        assertTrue(validator.validateDeadline("").isValid());
        assertTrue(validator.validateDeadline("2026-12-10").isValid());
        assertFalse(validator.validateDeadline("10-12-2026").isValid());
    }

    @Test
    void availableHoursRejectsNegative() {
        assertTrue(validator.validateAvailableHours(4.5).isValid());
        assertFalse(validator.validateAvailableHours(-0.5).isValid());
    }
}
