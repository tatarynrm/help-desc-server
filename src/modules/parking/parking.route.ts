import express from "express";
import { Pool } from "pg";
import { db } from "../../config/db";

const router = express.Router();


router.get("/all", async (req, res) => {
  try {
    // Опціональні параметри фільтрації дат
    const { startDate, endDate, page = "1", limit = "100" } = req.query;
    console.log(req.query);
    

    // Перевірка і парсинг параметрів
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    // SQL умови для дат (фільтрація по start_date)
    let whereClause = "";
    const params: any[] = [];

    if (startDate) {
      params.push(startDate);
      whereClause += ` AND start_date >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      whereClause += ` AND start_date <= $${params.length}`;
    }

    // Загальний запит з пагінацією
    const queryText = `
      SELECT *
      FROM parked_cars
      WHERE 1=1
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
    params.push(limitNum, offset);

    const { rows } = await db.query(queryText, params);

    // Отримати загальну кількість для пагінації
    const countQuery = `
      SELECT COUNT(*) FROM parked_cars WHERE 1=1 ${whereClause}
    `;
    const countRes = await db.query(countQuery, params.slice(0, params.length - 2));
    const total = parseInt(countRes.rows[0].count, 10);

    res.json({ data: rows, total });
  } catch (error) {
    console.error("Error fetching parked cars:", error);
    res.status(500).json({ error: "Server error" });
  }
});
router.post("/create", async (req, res) => {
     const {brand,car_number,model,vin_number,start_date,end_date} = req.body
     const _endDate = end_date !== '' ? end_date : null
  try {
 

    const result = await db.query(
      `INSERT INTO parked_cars (brand,car_number,model,vin_number,start_date,end_date) VALUES ($1,$2,$3,$4,$5,$6)`,
      [brand,car_number,model,vin_number,start_date,_endDate]
    );
    console.log(result,'RESULT INSERT OPRAKL');
    
    res.json({ success: true });
  } catch (error) {
    console.error("Error fetching parked cars:", error);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
