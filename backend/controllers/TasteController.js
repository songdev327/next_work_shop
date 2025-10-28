const { PrismaClient } = require('@prisma/client');
const { remove } = require('./FoodSizeController');
const prisma = new PrismaClient();

module.exports = {
    create: async (req, res) => {
        try {
            await prisma.taste.create({
                data: {
                    foodTypeId: req.body.foodTypeId,
                    name: req.body.name,
                    remark: req.body.remark,
                    shopId: req.body.shopId, // ✅ เพิ่มตรงนี้
                }
            })

            return res.send({ message: 'success' })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    list: async (req, res) => {
        try {
            const rows = await prisma.taste.findMany({
                where: {
                    status: 'use',
                    shopId: Number(req.query.shopId),
                },
                select: {
                    id: true,
                    name: true,
                    remark: true,
                    foodTypeId: true,
                    FoodType: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
                orderBy: {
                    id: 'desc',
                },
            });

            return res.send({ results: rows })
        } catch (e) {
            return res.status(500).send({ error: e.message })
        }
    },
    remove: async (req, res) => {
        try {
            await prisma.taste.update({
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
            await prisma.taste.update({
                data: {
                    foodTypeId: req.body.foodTypeId,
                    name: req.body.name,
                    remark: req.body.remark,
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