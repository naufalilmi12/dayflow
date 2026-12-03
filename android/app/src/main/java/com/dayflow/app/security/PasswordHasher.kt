package com.dayflow.app.security

import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * Password hashing utility using PBKDF2WithHmacSHA256 with per-user random salt.
 * Plaintext passwords are never stored, persisted, or logged anywhere.
 */
object PasswordHasher {

    private const val ALGORITHM = "PBKDF2WithHmacSHA256"
    private const val PREFIX = "pbkdf2_sha256"
    private const val ITERATIONS = 120_000
    private const val SALT_BYTES = 16
    private const val KEY_LENGTH_BITS = 256

    private val secureRandom = SecureRandom()

    fun hashPassword(password: CharArray): String {
        val salt = ByteArray(SALT_BYTES)
        secureRandom.nextBytes(salt)
        val derived = deriveKey(password, salt, ITERATIONS, KEY_LENGTH_BITS)
        return try {
            val saltB64 = encodeBase64NoPad(salt)
            val hashB64 = encodeBase64NoPad(derived)
            "$PREFIX$$ITERATIONS$$saltB64$$hashB64"
        } finally {
            derived.fill(0)
        }
    }

    fun hashPassword(password: String): String {
        val chars = password.toCharArray()
        return try {
            hashPassword(chars)
        } finally {
            chars.fill('\u0000')
        }
    }

    fun verifyPassword(password: String, storedHash: String): Boolean {
        if (password.isEmpty() || storedHash.isBlank()) return false
        val parts = storedHash.split('$')
        if (parts.size != 4 || parts[0] != PREFIX) return false

        val iterations = parts[1].toIntOrNull()?.takeIf { it >= 10_000 } ?: return false
        val salt = runCatching { Base64.getDecoder().decode(parts[2]) }.getOrNull() ?: return false
        val expectedHash = runCatching { Base64.getDecoder().decode(parts[3]) }.getOrNull() ?: return false

        val chars = password.toCharArray()
        val candidate = try {
            deriveKey(chars, salt, iterations, expectedHash.size * 8)
        } finally {
            chars.fill('\u0000')
        }

        return try {
            MessageDigest.isEqual(candidate, expectedHash)
        } finally {
            candidate.fill(0)
        }
    }

    private fun deriveKey(
        password: CharArray,
        salt: ByteArray,
        iterations: Int,
        keyLengthBits: Int
    ): ByteArray {
        val spec = PBEKeySpec(password, salt, iterations, keyLengthBits)
        return try {
            val factory = SecretKeyFactory.getInstance(ALGORITHM)
            factory.generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }

    private fun encodeBase64NoPad(bytes: ByteArray): String =
        Base64.getEncoder().withoutPadding().encodeToString(bytes)
}
