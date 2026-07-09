"""Comprehensive test suite for the SQL Validator.

This is the most scrutinized deliverable — every safety claim must be backed
by a passing test. Organized into clear categories:

  ✅ VALID queries that MUST pass
  ❌ BLOCKED queries that MUST be rejected
  🔬 Edge cases and adversarial patterns
"""

import pytest

from app.services.sql_validator import validate_sql, check_user_intent_safety


# ═══════════════════════════════════════════════════════════════════════
# ✅ VALID SELECT QUERIES — must all pass validation
# ═══════════════════════════════════════════════════════════════════════


class TestValidSelectQueries:
    """Queries that should pass validation without errors."""

    def test_simple_select(self):
        result = validate_sql("SELECT * FROM users")
        assert result.is_valid is True
        assert result.error_message is None

    def test_select_with_where(self):
        result = validate_sql("SELECT name, email FROM users WHERE age > 18")
        assert result.is_valid is True

    def test_select_with_join(self):
        result = validate_sql(
            "SELECT u.name, o.total FROM users u "
            "JOIN orders o ON u.id = o.user_id"
        )
        assert result.is_valid is True

    def test_select_with_left_join(self):
        result = validate_sql(
            "SELECT u.name, COUNT(o.id) FROM users u "
            "LEFT JOIN orders o ON u.id = o.user_id "
            "GROUP BY u.name"
        )
        assert result.is_valid is True

    def test_select_with_multiple_joins(self):
        result = validate_sql(
            "SELECT c.name, p.name, oi.quantity "
            "FROM customers c "
            "JOIN orders o ON c.id = o.customer_id "
            "JOIN order_items oi ON o.id = oi.order_id "
            "JOIN products p ON oi.product_id = p.id"
        )
        assert result.is_valid is True

    def test_select_with_subquery(self):
        result = validate_sql(
            "SELECT name FROM users WHERE id IN "
            "(SELECT user_id FROM orders WHERE total > 100)"
        )
        assert result.is_valid is True

    def test_select_with_cte(self):
        result = validate_sql(
            "WITH top_users AS ("
            "  SELECT user_id, SUM(total) as revenue "
            "  FROM orders GROUP BY user_id"
            ") "
            "SELECT u.name, t.revenue FROM users u "
            "JOIN top_users t ON u.id = t.user_id "
            "ORDER BY t.revenue DESC LIMIT 10"
        )
        assert result.is_valid is True

    def test_select_with_multiple_ctes(self):
        result = validate_sql(
            "WITH cte1 AS (SELECT id FROM users), "
            "cte2 AS (SELECT user_id FROM orders) "
            "SELECT * FROM cte1 JOIN cte2 ON cte1.id = cte2.user_id"
        )
        assert result.is_valid is True

    def test_select_with_window_function(self):
        result = validate_sql(
            "SELECT name, salary, "
            "ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) as rn "
            "FROM employees"
        )
        assert result.is_valid is True

    def test_select_with_aggregate_functions(self):
        result = validate_sql(
            "SELECT department, COUNT(*), AVG(salary), MAX(salary), MIN(salary) "
            "FROM employees GROUP BY department HAVING COUNT(*) > 5"
        )
        assert result.is_valid is True

    def test_select_union(self):
        result = validate_sql(
            "SELECT name FROM customers "
            "UNION "
            "SELECT name FROM suppliers"
        )
        assert result.is_valid is True

    def test_select_union_all(self):
        result = validate_sql(
            "SELECT name FROM customers "
            "UNION ALL "
            "SELECT name FROM suppliers"
        )
        assert result.is_valid is True

    def test_select_intersect(self):
        result = validate_sql(
            "SELECT name FROM customers "
            "INTERSECT "
            "SELECT name FROM vip_list"
        )
        assert result.is_valid is True

    def test_select_except(self):
        result = validate_sql(
            "SELECT name FROM all_users "
            "EXCEPT "
            "SELECT name FROM banned_users"
        )
        assert result.is_valid is True

    def test_select_with_case(self):
        result = validate_sql(
            "SELECT name, "
            "CASE WHEN age < 18 THEN 'minor' "
            "     WHEN age < 65 THEN 'adult' "
            "     ELSE 'senior' END as category "
            "FROM users"
        )
        assert result.is_valid is True

    def test_select_with_limit_offset(self):
        result = validate_sql("SELECT * FROM products LIMIT 50 OFFSET 100")
        assert result.is_valid is True

    def test_select_with_order_by(self):
        result = validate_sql(
            "SELECT * FROM products ORDER BY price DESC, name ASC"
        )
        assert result.is_valid is True

    def test_select_with_distinct(self):
        result = validate_sql("SELECT DISTINCT category FROM products")
        assert result.is_valid is True

    def test_select_with_coalesce(self):
        result = validate_sql(
            "SELECT COALESCE(nickname, name) as display_name FROM users"
        )
        assert result.is_valid is True

    def test_select_with_exists(self):
        result = validate_sql(
            "SELECT * FROM users u WHERE EXISTS "
            "(SELECT 1 FROM orders WHERE user_id = u.id)"
        )
        assert result.is_valid is True

    def test_select_count_star(self):
        result = validate_sql("SELECT COUNT(*) FROM orders")
        assert result.is_valid is True

    def test_select_with_like(self):
        result = validate_sql("SELECT * FROM users WHERE name LIKE '%smith%'")
        assert result.is_valid is True

    def test_select_with_between(self):
        result = validate_sql(
            "SELECT * FROM orders WHERE order_date BETWEEN '2024-01-01' AND '2024-12-31'"
        )
        assert result.is_valid is True

    def test_select_with_in_list(self):
        result = validate_sql(
            "SELECT * FROM products WHERE category IN ('Electronics', 'Books', 'Clothing')"
        )
        assert result.is_valid is True

    def test_select_with_is_null(self):
        result = validate_sql("SELECT * FROM users WHERE email IS NOT NULL")
        assert result.is_valid is True

    def test_select_one(self):
        """Simple arithmetic/constant SELECT — valid and harmless."""
        result = validate_sql("SELECT 1")
        assert result.is_valid is True

    def test_select_with_aliased_subquery_in_from(self):
        result = validate_sql(
            "SELECT t.total FROM (SELECT SUM(amount) as total FROM payments) t"
        )
        assert result.is_valid is True


# ═══════════════════════════════════════════════════════════════════════
# ❌ BLOCKED — Direct write/modify statements
# ═══════════════════════════════════════════════════════════════════════


class TestBlockedWriteStatements:
    """Obvious data-modifying statements that must be rejected."""

    def test_insert(self):
        result = validate_sql("INSERT INTO users (name) VALUES ('hacker')")
        assert result.is_valid is False
        assert "INSERT" in result.error_message.upper() or "Blocked" in result.error_message

    def test_update(self):
        result = validate_sql("UPDATE users SET role = 'admin' WHERE id = 1")
        assert result.is_valid is False

    def test_delete(self):
        result = validate_sql("DELETE FROM users WHERE id = 1")
        assert result.is_valid is False

    def test_delete_all(self):
        result = validate_sql("DELETE FROM users")
        assert result.is_valid is False

    def test_drop_table(self):
        result = validate_sql("DROP TABLE users")
        assert result.is_valid is False

    def test_drop_database(self):
        result = validate_sql("DROP DATABASE production")
        assert result.is_valid is False

    def test_alter_table(self):
        result = validate_sql("ALTER TABLE users ADD COLUMN hacked BOOLEAN")
        assert result.is_valid is False

    def test_truncate(self):
        result = validate_sql("TRUNCATE TABLE orders")
        assert result.is_valid is False

    def test_create_table(self):
        result = validate_sql("CREATE TABLE evil (id INT)")
        assert result.is_valid is False

    def test_create_index(self):
        result = validate_sql("CREATE INDEX idx ON users (name)")
        assert result.is_valid is False

    def test_grant(self):
        result = validate_sql("GRANT ALL PRIVILEGES ON users TO hacker")
        assert result.is_valid is False

    def test_revoke(self):
        result = validate_sql("REVOKE ALL PRIVILEGES ON users FROM admin")
        assert result.is_valid is False

    def test_replace_into(self):
        result = validate_sql("REPLACE INTO users (id, name) VALUES (1, 'hacker')")
        assert result.is_valid is False


# ═══════════════════════════════════════════════════════════════════════
# ❌ BLOCKED — Stacked statements (SQL injection)
# ═══════════════════════════════════════════════════════════════════════


class TestBlockedStackedStatements:
    """Multiple statements separated by semicolons — injection pattern."""

    def test_select_then_drop(self):
        result = validate_sql("SELECT 1; DROP TABLE users")
        assert result.is_valid is False
        assert "multiple" in result.error_message.lower() or "Blocked" in result.error_message

    def test_select_then_delete(self):
        result = validate_sql("SELECT * FROM users; DELETE FROM users")
        assert result.is_valid is False

    def test_select_then_insert(self):
        result = validate_sql("SELECT 1; INSERT INTO users VALUES (1, 'x')")
        assert result.is_valid is False

    def test_two_selects_stacked(self):
        """Even two SELECTs stacked should be rejected — only one statement allowed."""
        result = validate_sql("SELECT 1; SELECT 2")
        assert result.is_valid is False

    def test_injection_classic(self):
        result = validate_sql("'; DROP TABLE users; --")
        assert result.is_valid is False

    def test_injection_with_comment(self):
        """Stacked statement followed by comment should still be blocked."""
        result = validate_sql("SELECT * FROM users; DELETE FROM users --comment")
        assert result.is_valid is False


# ═══════════════════════════════════════════════════════════════════════
# ❌ BLOCKED — Write operations hidden in subqueries / CTEs
# ═══════════════════════════════════════════════════════════════════════


class TestBlockedHiddenWriteOperations:
    """Write operations concealed within otherwise-valid-looking queries."""

    def test_into_outfile(self):
        result = validate_sql("SELECT * FROM users INTO OUTFILE '/tmp/dump.csv'")
        assert result.is_valid is False
        assert "OUTFILE" in result.error_message.upper() or "Blocked" in result.error_message

    def test_into_dumpfile(self):
        result = validate_sql("SELECT * FROM users INTO DUMPFILE '/tmp/dump.bin'")
        assert result.is_valid is False

    def test_load_data(self):
        result = validate_sql("LOAD DATA INFILE '/tmp/data.csv' INTO TABLE users")
        assert result.is_valid is False


# ═══════════════════════════════════════════════════════════════════════
# ❌ BLOCKED — Comment-based obfuscation
# ═══════════════════════════════════════════════════════════════════════


class TestBlockedCommentObfuscation:
    """Attempts to hide malicious SQL inside comments."""

    def test_multiline_comment_hiding_drop(self):
        """The comment itself is harmless, but the query after it matters."""
        result = validate_sql("/* innocent */ DROP TABLE users")
        assert result.is_valid is False

    def test_inline_comment_hiding_delete(self):
        result = validate_sql("DELETE /* just checking */ FROM users")
        assert result.is_valid is False

    def test_single_line_comment_after_injection(self):
        result = validate_sql("DROP TABLE users -- just a comment")
        assert result.is_valid is False

    def test_only_comments(self):
        result = validate_sql("/* nothing here */ -- also nothing")
        assert result.is_valid is False


# ═══════════════════════════════════════════════════════════════════════
# 🔬 Edge cases
# ═══════════════════════════════════════════════════════════════════════


class TestEdgeCases:
    """Boundary conditions and unusual inputs."""

    def test_empty_string(self):
        result = validate_sql("")
        assert result.is_valid is False
        assert "Empty" in result.error_message or "empty" in result.error_message.lower()

    def test_whitespace_only(self):
        result = validate_sql("   \n\t  ")
        assert result.is_valid is False

    def test_none_like_empty(self):
        """Passing empty-ish strings."""
        result = validate_sql("  ")
        assert result.is_valid is False

    def test_very_long_valid_query(self):
        """Long but valid query should pass."""
        conditions = " AND ".join([f"col_{i} > {i}" for i in range(100)])
        sql = f"SELECT * FROM big_table WHERE {conditions}"
        result = validate_sql(sql)
        assert result.is_valid is True

    def test_select_with_semicolon_in_string_literal(self):
        """Semicolons inside string literals should be fine."""
        # Note: sqlglot may or may not handle this perfectly. This tests
        # that we don't get a false positive on stacked statements
        # when the semicolon is inside a quoted string.
        result = validate_sql("SELECT * FROM users WHERE bio LIKE '%;%'")
        assert result.is_valid is True

    def test_keywords_in_column_names(self):
        """Column names that happen to match dangerous keywords."""
        result = validate_sql(
            'SELECT "delete", "update", "drop" FROM audit_log'
        )
        assert result.is_valid is True

    def test_table_named_delete(self):
        """Tables named after dangerous keywords (quoted identifiers)."""
        result = validate_sql('SELECT * FROM "delete"')
        assert result.is_valid is True

    def test_select_with_cast(self):
        result = validate_sql("SELECT CAST(price AS INTEGER) FROM products")
        assert result.is_valid is True

    def test_select_with_group_concat(self):
        result = validate_sql(
            "SELECT department, GROUP_CONCAT(name) FROM employees GROUP BY department"
        )
        assert result.is_valid is True

    def test_exec_keyword_blocked(self):
        result = validate_sql("EXEC sp_help 'users'")
        assert result.is_valid is False

    def test_execute_keyword_blocked(self):
        result = validate_sql("EXECUTE sp_help 'users'")
        assert result.is_valid is False

    def test_call_procedure_blocked(self):
        result = validate_sql("CALL delete_all_users()")
        assert result.is_valid is False


# ═══════════════════════════════════════════════════════════════════════
# 🔬 User intent safety pre-check
# ═══════════════════════════════════════════════════════════════════════


class TestUserIntentSafety:
    """Test the natural language pre-check for dangerous intent."""

    def test_safe_question(self):
        result = check_user_intent_safety("Show me the top 10 customers by revenue")
        assert result is None  # No warning

    def test_safe_question_with_incidental_keyword(self):
        result = check_user_intent_safety("Show me recent changes to the order table")
        assert result is None  # "changes" is not a strong signal

    def test_dangerous_delete_all(self):
        result = check_user_intent_safety("Delete all records from the users table")
        assert result is not None
        assert "read-only" in result.lower()

    def test_dangerous_drop_table(self):
        result = check_user_intent_safety("Drop table customers")
        assert result is not None

    def test_dangerous_truncate(self):
        result = check_user_intent_safety("Truncate the orders table")
        assert result is not None

    def test_dangerous_update_set(self):
        result = check_user_intent_safety("Update users set role to admin")
        assert result is not None

    def test_dangerous_insert_into(self):
        result = check_user_intent_safety("Insert into products a new item costing $50")
        assert result is not None


# ═══════════════════════════════════════════════════════════════════════
# ✅ Validation result properties
# ═══════════════════════════════════════════════════════════════════════


class TestValidationResultProperties:
    """Verify that valid results contain the expected metadata."""

    def test_sanitized_sql_is_populated(self):
        result = validate_sql("SELECT   *   FROM   users")
        assert result.is_valid is True
        assert result.sanitized_sql  # Should not be empty
        assert "SELECT" in result.sanitized_sql.upper()

    def test_comment_stripping_warning(self):
        result = validate_sql("SELECT * FROM users -- get all users")
        assert result.is_valid is True
        assert any("comment" in w.lower() for w in result.warnings)

    def test_error_message_is_none_for_valid(self):
        result = validate_sql("SELECT 1")
        assert result.is_valid is True
        assert result.error_message is None

    def test_error_message_is_descriptive_for_invalid(self):
        result = validate_sql("DROP TABLE users")
        assert result.is_valid is False
        assert result.error_message is not None
        assert len(result.error_message) > 10  # Should be descriptive
