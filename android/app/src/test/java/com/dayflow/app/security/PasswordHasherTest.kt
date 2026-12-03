package com.dayflow.app.security

import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PasswordHasherTest {

    @Test
    fun hashPassword_usesPbkdf2FormatWithRandomSaltAndNeverStoresPlaintext() {
        val raw = "DayflowSecure!2026"
        val hash1 = PasswordHasher.hashPassword(raw)
        val hash2 = PasswordHasher.hashPassword(raw)

        assertTrue(hash1.startsWith("pbkdf2_sha256$120000$"))
        assertTrue(hash2.startsWith("pbkdf2_sha256$120000$"))
        assertNotEquals("Salts must be unique per hash", hash1, hash2)
        assertFalse("Plaintext password must never appear in stored hash", hash1.contains(raw))
    }

    @Test
    fun verifyPassword_acceptsValidPasswordAndRejectsWrongOrTamperedInputs() {
        val raw = "StrongPass#987"
        val stored = PasswordHasher.hashPassword(raw)

        assertTrue(PasswordHasher.verifyPassword(raw, stored))
        assertFalse(PasswordHasher.verifyPassword("WrongPass#987", stored))
        assertFalse(PasswordHasher.verifyPassword("", stored))
        assertFalse(PasswordHasher.verifyPassword(raw, ""))
        assertFalse(PasswordHasher.verifyPassword(raw, "pbkdf2_sha256$120000$invalid$hash"))

        // Tamper final character of stored hash
        val lastChar = stored.last()
        val replacement = if (lastChar == 'A') 'B' else 'A'
        val tampered = stored.dropLast(1) + replacement
        assertFalse("Tampered hash must fail verification", PasswordHasher.verifyPassword(raw, tampered))
    }
}
