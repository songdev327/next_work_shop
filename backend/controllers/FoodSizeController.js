const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

module.exports = {
    create: async (req, res) => {
        try {
            await prisma.foodSize.create({
                data: {
                    foodTypeId: req.body.foodTypeId,
                    name: req.body.name,
                    remark: req.body.remark,
                    moneyAdded: req.body.moneyAdded,
                    shopId: req.body.shopId, // ✅ เพิ่มตรงนี้
                    status: 'use'
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    list: async (req, res) => {
        try {
            const shopId = Number(req.query.shopId); // ✅ ดึงจาก query

            if (!shopId) {
                return res.status(400).send({ error: 'shopId is required' });
            }

            const rows = await prisma.foodSize.findMany({
                include: {
                    FoodType: true
                },
                where: {
                    status: 'use',
                    shopId: shopId  // ✅ filter ด้วย shopId
                },
                orderBy: {
                    id: 'desc'
                }
            });

            return res.send({ results: rows });
        } catch (e) {
            return res.status(500).send({ error: e.message });
        }
    },
    remove: async (req, res) => {
        try {
            await prisma.foodSize.update({
                data: {
                    status: 'delete'
                },
                where: {
                    id: parseInt(req.params.id)
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    update: async (req, res) => {
        try {
            await prisma.foodSize.update({
                data: {
                    foodTypeId: req.body.foodTypeId,
                    name: req.body.name,
                    remark: req.body.remark,
                    moneyAdded: req.body.moneyAdded,
                    shopId: req.body.shopId  // ✅ เพิ่มถ้าต้องการอัปเดต
                },
                where: {
                    id: req.body.id
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    }
}