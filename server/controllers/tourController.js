const db = require('../config/db');

// Returnează guides.id pentru utilizatorul logat
const getGuideIdForUser = async (userId) => {
    const r = await db.query('SELECT id FROM guides WHERE user_id = $1', [userId]);
    return r.rows.length ? r.rows[0].id : null;
};

exports.getAllTours = async (req, res) => {
    try {
        const { search, theme, date, maxPrice, max_price, duration } = req.query;
        const priceLimit = maxPrice || max_price;

        let queryStr = `
            SELECT t.*,
                   g.bio AS guide_bio,
                   u.name AS guide_name,
                   (SELECT COALESCE(SUM(td.available_spots), 0)
                      FROM tour_dates td
                     WHERE td.tour_id = t.id AND td.date_time > NOW()) AS available_spots
            FROM tours t
            JOIN guides g ON t.guide_id = g.id
            JOIN users u ON g.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (search) {
            params.push(`%${search}%`);
            queryStr += ` AND (t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`;
        }
        if (theme) {
            params.push(theme);
            queryStr += ` AND t.theme = $${params.length}`;
        }
        if (priceLimit) {
            params.push(priceLimit);
            queryStr += ` AND t.price <= $${params.length}`;
        }
        if (duration) {
            params.push(duration);
            queryStr += ` AND t.duration_hours <= $${params.length}`;
        }
        if (date) {
            params.push(date);
            queryStr += ` AND EXISTS (SELECT 1 FROM tour_dates td
                                       WHERE td.tour_id = t.id AND td.date_time::date = $${params.length}::date)`;
        }

        queryStr += ' ORDER BY t.created_at DESC;';

        const result = await db.query(queryStr, params);
        return res.status(200).json(result.rows);
    } catch (error) {
        console.error('Eroare la obținerea tururilor:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.getTourById = async (req, res) => {
    try {
        const { id } = req.params;

        const tourResult = await db.query(
            `SELECT t.*,
                    u.name AS guide_name,
                    g.bio AS guide_bio,
                    g.avatar_url AS guide_avatar_url,
                    g.activity_area
             FROM tours t
             JOIN guides g ON t.guide_id = g.id
             JOIN users u ON g.user_id = u.id
             WHERE t.id = $1;`,
            [id]
        );

        if (tourResult.rows.length === 0) {
            return res.status(404).json({ error: 'Turul nu a fost găsit.' });
        }

        const datesResult = await db.query(
            `SELECT id, date_time, max_spots, available_spots
             FROM tour_dates
             WHERE tour_id = $1 AND date_time > NOW()
             ORDER BY date_time ASC;`,
            [id]
        );

        const reviewsResult = await db.query(
            `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS tourist_name
             FROM reviews r
             JOIN users u ON r.tourist_id = u.id
             WHERE r.tour_id = $1
             ORDER BY r.created_at DESC;`,
            [id]
        );

        const tour = tourResult.rows[0];
        tour.dates = datesResult.rows;
        tour.reviews = reviewsResult.rows;

        return res.status(200).json(tour);
    } catch (error) {
        console.error('Eroare la detaliile turului:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.createTour = async (req, res) => {
    try {
        console.log('BODY:', req.body);
        console.log('FILE:', req.file);

        const { title, description, theme, price, duration_hours, meeting_point } = req.body;

        let dates = null;
        try { dates = JSON.parse(req.body.dates); } catch { /* rămâne null */ }

        if (!title || !description || !theme || !meeting_point || !Array.isArray(dates) || dates.length === 0) {
            return res.status(400).json({ error: 'Date incomplete pentru crearea turului.' });
        }

        const guideId = await getGuideIdForUser(req.user.id);
        if (!guideId) {
            return res.status(403).json({ error: 'Nu ai un profil de ghid.' });
        }

        const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

        const tourResult = await db.query(
            `INSERT INTO tours (guide_id, title, description, theme, price, duration_hours, meeting_point, image_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *;`,
            [guideId, title, description, theme, price || 0, duration_hours || null, meeting_point, imageUrl]
        );
        const newTour = tourResult.rows[0];

        for (const session of dates) {
            await db.query(
                `INSERT INTO tour_dates (tour_id, date_time, max_spots, available_spots)
                 VALUES ($1, $2, $3, $4)`,
                [newTour.id, session.date_time, session.max_spots, session.max_spots]
            );
        }

        return res.status(201).json({ message: 'Tur creat cu succes!', tour: newTour });
    } catch (error) {
        console.error('Eroare la crearea turului:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.updateTour = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, theme, price, duration_hours, meeting_point } = req.body;

        const guideId = await getGuideIdForUser(req.user.id);
        if (!guideId) {
            return res.status(403).json({ error: 'Nu ai un profil de ghid.' });
        }

        const result = await db.query(
            `UPDATE tours
             SET title = COALESCE($1, title),
                 description = COALESCE($2, description),
                 theme = COALESCE($3, theme),
                 price = COALESCE($4, price),
                 duration_hours = COALESCE($5, duration_hours),
                 meeting_point = COALESCE($6, meeting_point)
             WHERE id = $7 AND guide_id = $8
             RETURNING *;`,
            [title, description, theme, price, duration_hours, meeting_point, id, guideId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Turul nu există sau nu îți aparține.' });
        }
        return res.status(200).json({ message: 'Tur actualizat cu succes!', tour: result.rows[0] });
    } catch (error) {
        console.error('Eroare la actualizarea turului:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};

exports.deleteTour = async (req, res) => {
    try {
        const { id } = req.params;

        const guideId = await getGuideIdForUser(req.user.id);
        if (!guideId) {
            return res.status(403).json({ error: 'Nu ai un profil de ghid.' });
        }

        const result = await db.query(
            'DELETE FROM tours WHERE id = $1 AND guide_id = $2 RETURNING id;',
            [id, guideId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Turul nu există sau nu îți aparține.' });
        }
        return res.status(200).json({ message: 'Tur șters cu succes!' });
    } catch (error) {
        console.error('Eroare la ștergerea turului:', error);
        return res.status(500).json({ error: 'Eroare internă de server.' });
    }
};