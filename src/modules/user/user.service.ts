import { db } from '../../config/db';

class UserService {
  async getUser(data: any) {
  
    
    
    const result = await db.query(`select * from users`);
    return result.rows;
  }
}

export const userService = new UserService();
