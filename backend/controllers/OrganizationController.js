const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');

module.exports = {
  // upsert by shopId
  create: async (req, res) => {
    try {
      const {
        name, phone, address, email, website,
        promptpay, logo, taxCode, shopId
      } = req.body;

      if (!shopId) return res.status(400).send({ message: 'shopId is required' });

      const exist = await prisma.organization.findFirst({
        where: { shopId: Number(shopId) },
        orderBy: { id: 'desc' }
      });

      if (!exist) {
        await prisma.organization.create({
          data: {
            name, phone, address, email, website,
            promptpay, logo: logo || 'default-logo.png',
            taxCode: taxCode || '',
            shopId: Number(shopId),
          }
        });
      } else {
        // ถ้าเปลี่ยนโลโก้ ให้ลบไฟล์เก่า (ถ้ามีและไม่ใช่ default)
        if (logo && logo !== exist.logo && exist.logo && exist.logo !== 'default-logo.png') {
          const oldPath = `./uploads/${exist.logo}`;
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }

        await prisma.organization.update({
          where: { id: exist.id },
          data: {
            name, phone, address, email, website,
            promptpay, logo: logo || exist.logo,
            taxCode: taxCode || '',
          }
        });
      }

      return res.send({ message: 'success' });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },

  // ดึงตาม shopId
  info: async (req, res) => {
    try {
      const shopId = Number(req.query.shopId);
      if (!shopId) return res.send({ result: null }); // ให้หน้า UI เป็นค่าว่าง

      const organization = await prisma.organization.findFirst({
        where: { shopId },
        orderBy: { id: 'desc' }
      });
      return res.send({ result: organization || null });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  },

  // upload: ไม่อัปเดต DB
  upload: async (req, res) => {
    try {
      const file = req.files?.file;
      if (!file) return res.status(400).send({ message: 'file is required' });

      const extension = file.name.split('.').pop();
      const fileName = `logo_${Date.now()}.${extension}`;
      await file.mv(`./uploads/${fileName}`);

      return res.send({ fileName });
    } catch (err) {
      return res.status(500).send({ message: err.message });
    }
  }
};
