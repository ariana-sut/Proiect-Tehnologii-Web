const db = require('../config/db');

exports.getAllUsers = async (req, res) => {
    try {
        const result = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC;');
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error('Eroare la obținerea utilizatorilor:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.deleteUserAsAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const checkUser = await db.query('SELECT id, role FROM users WHERE id = $1;', [id]);
        if (checkUser.rows.length === 0) {
            return res.status(404).json({ error: 'Utilizatorul nu a fost găsit.' });
        }
        if (checkUser.rows[0].role === 'admin') {
            return res.status(400).json({ error: 'Contul de administrator nu poate fi șters.' });
        }

        const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, name, email, role;', [id]);
        return res.status(200).json({
            message: 'Utilizatorul a fost șters cu succes de către administrator.',
            deletedUser: result.rows[0]
        });
    } catch (error) {
        console.error('Eroare la ștergerea utilizatorului de către admin:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.getAllTours = async (req, res) => {
    try {
        const query = `
            SELECT
                t.id,
                t.title,
                t.theme,
                t.price,
                t.created_at,
                u.name AS guide_name
            FROM tours t
            LEFT JOIN guides g ON t.guide_id = g.id
            LEFT JOIN users u ON g.user_id = u.id
            ORDER BY t.created_at DESC;
        `;
        const result = await db.query(query);
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error('Eroare la obținerea tururilor pentru admin:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.deleteTourAsAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const deleteQuery = 'DELETE FROM tours WHERE id = $1 RETURNING *;';
        const result = await db.query(deleteQuery, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Turul nu a fost găsit.' });
        }

        return res.status(200).json({
            message: 'Turul a fost șters cu succes de către administrator.',
            deletedTour: result.rows[0]
        });

    } catch (error) {
        console.error('Eroare la ștergerea turului de către admin:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.getAllReviews = async (req, res) => {
    try {
        const query = `
            SELECT
                r.id,
                r.tour_id,
                r.tourist_id,
                r.rating,
                r.comment,
                r.created_at,
                t.title AS tour_title,
                u.name AS tourist_name
            FROM reviews r
            LEFT JOIN tours t ON r.tour_id = t.id
            LEFT JOIN users u ON r.tourist_id = u.id
            ORDER BY r.created_at DESC;
        `;
        const result = await db.query(query);
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error('Eroare la obținerea recenziilor pentru admin:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.deleteReviewAsAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query('DELETE FROM reviews WHERE id = $1 RETURNING *;', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Recenzia nu a fost găsită.' });
        }

        return res.status(200).json({ message: 'Recenzia a fost eliminată cu succes de administrator.' });

    } catch (error) {
        console.error('Eroare la ștergerea recenziei:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};