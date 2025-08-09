import { db } from '../../config/db';

class ParkingSerivce {
  async getAllParkingCars() {
  
    
    
    const result = await db.query(`select * from users`);
    return result.rows;
  }
}

export const parkingSerivce = new ParkingSerivce();
