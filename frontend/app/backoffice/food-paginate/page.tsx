'use client'

import { useState, useEffect } from "react";
import axios from "axios";
import config from "@/app/config";
import Swal from "sweetalert2";

interface Food {
    id: number;
    name: string;
    price: number;
}

const SHOP_KEY = 'shopId';

export default function FoodPaginate() {
    const [foods, setFoods] = useState<Food[]>([]);
    const [totalPage, setTotalPage] = useState(0);
    const [totalItems, setTotalItems] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(2);
    const [shopId, setShopId] = useState<number>(1);
    const [shopName, setShopName] = useState<string>('');

    useEffect(() => {
        // ดึง shopId จาก localStorage ครั้งแรก
        const sid = Number(localStorage.getItem(SHOP_KEY) || '1');
        const sname = localStorage.getItem('shopName') || '';
        setShopId(sid);
        setShopName(sname);
        fetchData(1, sid);
    }, []);

    // เมื่อเปลี่ยนจำนวนรายการ/หน้า ให้โหลดใหม่ตั้งแต่หน้า 1
    useEffect(() => {
        fetchData(1, shopId);
        setCurrentPage(1);
    }, [itemsPerPage, shopId]);


    const fetchData = async (page: number = 1, sid?: number) => {
        try {
            const headers = {
                Authorization: 'Bearer ' + (localStorage.getItem(config.token) ?? '')
            };

            const res = await axios.post(
                `${config.apiServer}/api/food/paginate`,
                {
                    page,
                    itemsPerPage,
                    shopId: sid ?? shopId, // ✅ ส่ง shopId เสมอ
                },
                { headers }
            );

            setFoods(res.data.results);
            setTotalPage(res.data.totalPage);
            setTotalItems(res.data.totalItems);
        } catch (e) {
            Swal.fire({ title: 'error', text: (e as Error).message, icon: 'error' });
        }
    };

    const changePage = (page: number) => {
        if (page > 0 && page <= totalPage) {
            setCurrentPage(page);
            fetchData(page);

        }
    }

    return (
        <div className="card mt-3">
            <div className="card-header">รายการอาหาร
                <span className="badge bg-info text-dark ml-2">
                    [{shopId ?? '-'}] {shopName || '-'}
                </span>
            </div>
            <div className="card-body">
                <table className="table table-bordered">
                    <thead>
                        <tr>
                            <th>ชื่ออาหาร</th>
                            <th className="text-end" style={{ width: '100px' }}>ราคา</th>
                        </tr>
                    </thead>
                    <tbody>
                        {foods.map((food: Food) => (
                            <tr key={food.id}>
                                <td>{food.name}</td>
                                <td className="text-end">{food.price}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="mt-2">
                    <div>จำนวนรายการ: {totalItems} จำนวนหน้า: {totalPage}</div>
                </div>

                <div className="mt-2">
                    <select
                        className="form-select w-auto d-inline-block"
                        value={itemsPerPage}
                        onChange={(e) => setItemsPerPage(parseInt(e.target.value))}
                    >
                        {[2, 5, 10, 20].map((num) => (
                            <option key={num} value={num}>
                                {num} รายการ/หน้า
                            </option>
                        ))}
                    </select>
                    <button disabled={currentPage === 1} className="btn btn-primary me-1" onClick={() => changePage(1)}>
                        <i className="fa fa-chevron-left me-2"></i>หน้าแรก
                    </button>
                    <button className="btn btn-primary me-1" onClick={() => changePage(currentPage - 1)}>
                        <i className="fa fa-chevron-left"></i>
                    </button>
                    {Array.from({ length: totalPage }, (_, index) => (
                        <button
                            key={index}
                            disabled={currentPage === index + 1}
                            className={`btn btn-primary me-1 ${currentPage === index + 1 ? 'active' : ''}`}
                            onClick={() => changePage(index + 1)}>
                            {index + 1}
                        </button>
                    ))}
                    <button disabled={currentPage === totalPage} className="btn btn-primary me-1" onClick={() => changePage(currentPage + 1)}>
                        <i className="fa fa-chevron-right"></i>
                    </button>
                    <button disabled={currentPage === totalPage} className="btn btn-primary" onClick={() => changePage(totalPage)}>
                        <i className="fa fa-chevron-right me-2"></i>หน้าสุดท้าย
                    </button>
                </div>
            </div>
        </div>
    )
}
