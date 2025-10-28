// controllers/UserController.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'pos_secret';

module.exports = {
  signIn: async (req, res) => {
    try {
      const { username, password } = req.body;

      const user = await prisma.user.findFirst({
        where: { username, password, status: 'use' },
        include: { Shop: { select: { id: true, name: true } } },
      });
      if (!user) return res.status(401).send({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });

      const token = jwt.sign(
        { id: user.id, level: user.level, shopId: user.shopId },
        JWT_SECRET,
        { expiresIn: '1d' }
      );

      return res.send({
        token,
        id: user.id,
        name: user.name,
        level: user.level,               // 'superadmin' | 'admin' | 'user'
        shopId: user.shopId ?? null,     // ← แก้จาก nullll
        shopName: user.Shop?.name || null,
      });
    } catch (e) {
      return res.status(500).send({ error: e.message });
    }
  },

  create: async (req, res) => {
    try {
      await prisma.user.create({
        data: {
          name: req.body.name,
          username: req.body.username,
          password: req.body.password,
          level: req.body.level,   // admin | user (superadmin สร้างก็ได้)
          shopId: req.body.shopId, // ต้องส่งมาเสมอ
        },
      });
      return res.send({ message: 'success' });
    } catch (e) {
      return res.status(500).send({ error: e.message });
    }
  },

  // ⬇️ รับ shopId เป็น query, superadmin ไม่ส่งก็ได้ (ดูได้ทั้งหมด)
  list: async (req, res) => {
    try {
      const shopId = req.query.shopId ? Number(req.query.shopId) : undefined;

      const where = { status: 'use' };
      if (shopId) where.shopId = shopId;

      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          username: true,
          level: true,
          shopId: true,
          Shop: { select: { name: true } },
        },
        where,
        orderBy: { id: 'asc' },
      });

      return res.send({ results: users });
    } catch (e) {
      return res.status(500).send({ error: e.message });
    }
  },

  update: async (req, res) => {
    try {
      await prisma.user.update({
        where: { id: req.body.id },
        data: {
          name: req.body.name,
          username: req.body.username,
          password: req.body.password, // ถ้าไม่อัปเดต รหัสผ่าน ให้ส่งค่าปัจจุบันมา หรือเช็กก่อน
          level: req.body.level,
          shopId: req.body.shopId,     // อนุญาต superadmin แก้ได้
        },
      });
      return res.send({ message: 'success' });
    } catch (e) {
      return res.status(500).send({ error: e.message });
    }
  },

  remove: async (req, res) => {
    try {
      await prisma.user.update({
        where: { id: parseInt(req.params.id) },
        data: { status: 'delete' },
      });
      return res.send({ message: 'success' });
    } catch (e) {
      return res.status(500).send({ error: e.message });
    }
  },

  getLevelByToken: async (req, res) => {
    try {
      const token = (req.headers.authorization || '').split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      return res.send({ level: decoded.level, id: decoded.id, shopId: decoded.shopId });
    } catch (e) {
      return res.status(401).send({ error: 'Invalid token' });
    }
  },
};
