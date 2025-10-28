// controllers/ShopController.js
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

module.exports = {
  list: async (req, res) => {
    try {
      const shops = await prisma.shop.findMany({
        orderBy: { id: 'asc' }
      });
      return res.send({ results: shops });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },

  create: async (req, res) => {
    try {
      const shopData = {
        name: req.body.name,
        phone: req.body.phone,
        address: req.body.address,
        email: req.body.email,
        logo: req.body.logo || 'default-logo.png',
        promptpay: req.body.promptpay || '',
      };

      // 1) สร้างร้านใหม่
      const newShop = await prisma.shop.create({ data: shopData });

      // 2) สร้าง Organization ว่างๆ สำหรับร้านนี้ (ไม่ไปยุ่งแถวของร้านอื่น)
      await prisma.organization.create({
        data: {
          name: shopData.name || '',
          phone: shopData.phone || '',
          address: shopData.address || '',
          email: shopData.email || '',
          website: '',
          promptpay: shopData.promptpay || '',
          logo: shopData.logo || 'default-logo.png',
          taxCode: '',
          shopId: newShop.id,
        },
      });

      return res.send({ message: 'success', shop: newShop });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },

  update: async (req, res) => {
    try {
      const { id, ...data } = req.body;
      await prisma.shop.update({ where: { id: Number(id) }, data });
      return res.send({ message: 'success' });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },

  remove: async (req, res) => {
    try {
      const id = Number(req.params.id);
      // แนะนำทำ soft delete แทนการลบจริง เพื่อลดปัญหา FK
      await prisma.shop.update({ where: { id }, data: { status: 'inactive' } });
      return res.send({ message: 'success' });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },
};
