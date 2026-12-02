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

    if (!["confirmed", "rejected", "cancelled"].includes(status)) {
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