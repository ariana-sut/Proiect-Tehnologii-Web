const db = require("../config/db");

exports.getGuideTours = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT t.*
       FROM tours t
       JOIN guides g ON t.guide_id = g.id
       WHERE g.user_id = $1
       ORDER BY t.created_at DESC;`,
      [req.user.id]
    );
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Eroare la tururile ghidului:", error);
    return res.status(500).json({ error: "Eroare internă de server." });
  }
};

exports.getGuideReservations = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id,
              r.spots_reserved,
              r.status,
              r.created_at,
              td.date_time,
              t.title AS tour_title,
              u.name AS tourist_name,
              u.email AS tourist_email
       FROM reservations r
       JOIN tour_dates td ON r.tour_date_id = td.id
       JOIN tours t ON td.tour_id = t.id
       JOIN guides g ON t.guide_id = g.id
       JOIN users u ON r.tourist_id = u.id
       WHERE g.user_id = $1
       ORDER BY td.date_time ASC;`,
      [req.user.id]
    );
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Eroare la obținerea rezervărilor ghidului:", error);
    return res.status(500).json({ error: "Eroare internă de server." });
  }
};

exports.updateReservationStatus = async (req, res) => {
  const client = await db.getClient();
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    if (["confirmed", "rejected", "cancelled"].indexOf(status) === -1) {
      return res.status(400).json({
        error: 'Status invalid. Folosiți "confirmed", "rejected" sau "cancelled".',
      });
    }

    await client.query("BEGIN");

    const checkResult = await client.query(
      `SELECT r.*, td.id AS date_id, g.user_id AS owner_id
       FROM reservations r
       JOIN tour_dates td ON r.tour_date_id = td.id
       JOIN tours t ON td.tour_id = t.id
       JOIN guides g ON t.guide_id = g.id
       WHERE r.id = $1
       FOR UPDATE OF r;`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Rezervarea nu a fost găsită." });
    }

    const reservation = checkResult.rows[0];

    if (reservation.owner_id !== userId) {
      await client.query("ROLLBACK");
      return res.status(403).json({ error: "Nu aveți permisiunea să modificați această rezervare." });
    }

    if (["cancelled", "rejected"].includes(reservation.status)) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Rezervarea este deja anulată sau refuzată." });
    }

    const updateResult = await client.query(
      "UPDATE reservations SET status = $1 WHERE id = $2 RETURNING *;",
      [status, id]
    );

    // Refuzarea sau anularea eliberează locurile
    if (status === "cancelled" || status === "rejected") {
      await client.query(
        "UPDATE tour_dates SET available_spots = available_spots + $1 WHERE id = $2;",
        [reservation.spots_reserved, reservation.date_id]
      );
    }

    await client.query("COMMIT");

    return res.status(200).json({
      message: `Rezervarea a fost actualizată cu statusul: ${status}.`,
      reservation: updateResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Eroare la actualizarea statusului rezervării:", error);
    return res.status(500).json({ error: "Eroare internă de server." });
  } finally {
    client.release();
  }
};

exports.getGuideProfile = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.name, u.email, g.bio, g.activity_area, g.avatar_url
       FROM users u
       JOIN guides g ON g.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Profilul de ghid nu a fost găsit." });
    }
    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Eroare la obținerea profilului ghidului:", error);
    return res.status(500).json({ error: "Eroare internă de server." });
  }
};

exports.updateGuideProfile = async (req, res) => {
  const client = await db.getClient();
  try {
    const { name, activity_area, bio } = req.body;
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;

    await client.query("BEGIN");
    if (name && name.trim()) {
      await client.query("UPDATE users SET name = $1 WHERE id = $2", [name.trim(), req.user.id]);
    }
    const result = await client.query(
      `UPDATE guides
       SET bio = COALESCE($1, bio),
           activity_area = COALESCE($2, activity_area),
           avatar_url = COALESCE($3, avatar_url)
       WHERE user_id = $4
       RETURNING bio, activity_area, avatar_url`,
      [bio ?? null, activity_area ?? null, avatarUrl, req.user.id]
    );
    await client.query("COMMIT");

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Profilul de ghid nu a fost găsit." });
    }
    return res.status(200).json(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Eroare la actualizarea profilului ghidului:", error);
    return res.status(500).json({ error: "Eroare internă de server." });
  } finally {
    client.release();
  }
};