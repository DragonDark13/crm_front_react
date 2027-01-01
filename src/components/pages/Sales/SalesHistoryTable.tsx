import React, {useState, useEffect, useMemo} from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    TablePagination,
    TextField,
    Button,
    MenuItem,
    Checkbox,
    InputLabel,
    FormControl,
    Select,
    Tooltip,
    IconButton,
    Collapse,
    Box,
    Modal,
    Paper,
    Typography, DialogContent, DialogActions, Card, CardContent, Stack, Divider,
} from '@mui/material';
import {fetchSalesHistory} from "../../../api/_salesApi";
import {ShoppingBag, Inventory, CardGiftcard, Info, ExpandMore, Luggage} from "@mui/icons-material";
import SaleGiftSetDetails from "./SaleGiftSetDetails";
import SaleProductDetails from "./SaleProductDetails";
import CustomDialog from "../../dialogs/CustomDialog/CustomDialog";
import CancelButton from "../../Buttons/CancelButton";
import SalesHistoryInfoModal from "./SalesHistoryInfoModal";
import RenderHeaderCell from "../../_elements/RenderHeaderCell";
import clsx from "clsx";
import {ISupplierFull} from "../../../utils/types";


// Інтерфейс для постачальника
interface Supplier {
    id: number;
    name: string;
}

// Інтерфейс для пакування
interface Packaging {
    package_id: any;
    quantity: number;
    supplier: Supplier;  // Постачальник може бути або об'єктом, або рядком
    packaging_id: number;
    packaging_name: string;
    quantity_sold: number;
    unit_price: string;
    total_price: string;
}

// Інтерфейс для продукту
interface Product {
    quantity: number;
    product_id: number;
    name: string;
    quantity_sold: number;
    unit_price: string;
    total_price: string;
    supplier: Supplier;
}

// Основний інтерфейс для даних про продаж
export interface SaleItemInfo {
    packagings: Packaging[];  // Список пакувань
    products: Product[];  // Список продуктів
    cost_price: number;  // Собівартість продажу
    profit: number;  // Вигода (прибуток)
    gift_set_name: string;  // Назва подарункового набору
    sale_history_id: number;  // Ідентифікатор історії продажу
    product_name: string;  // Назва продукту чи набору
    categories: { id: number; name: string }[];  // Категорії товарів
    supplier: ISupplierFull;  // Постачальник
    customer: { id: number; name: string };  // Інформація про покупця
    customer_name?: string;
    quantity_sold: number;  // Кількість проданого
    unit_price: string;  // Ціна за одиницю
    total_price: string;  // Загальна ціна продажу
    sale_date: string;  // Дата продажу
    packaging_details: Packaging[];  // Деталі пакування
    type: string;  // Тип продажу: 'product' або 'gift_set'
}


const SalesHistoryTable: React.FC = () => {
    const [salesData, setSalesData] = useState<SaleItemInfo[]>([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    const [orderBy, setOrderBy] = useState<string>('sale_date');
    const [searchProduct, setSearchProduct] = useState<string>('');
    const [searchDate, setSearchDate] = useState<string>('');
    const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    const [expandedSale, setExpandedSale] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [selectedSale, setSelectedSale] = useState<SaleItemInfo | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        fetchSalesHistory<SaleItemInfo[]>(controller.signal)
            .then(setSalesData)
            .catch((error) => {
                if (!controller.signal.aborted) {
                    console.error('Помилка завантаження даних про продажі:', error);
                }
            });

        return () => controller.abort();
    }, []);

    const handleRequestSort = (property: string) => {
        const isAsc = orderBy === property && sortOrder === 'asc';
        setSortOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const handleFilterChange = (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>, type: string) => {
        if (type === 'product') {
            setSearchProduct(event.target.value);
        } else if (type === 'date') {
            setSearchDate(event.target.value);
        }
    };

    const handleCategoryChange = (event: React.ChangeEvent<{ value: unknown }>) => {
        const value = event.target.value as string[];
        setCategoryFilters(value);
    };

    const handleStartDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setStartDate(event.target.value);
    };

    const handleEndDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setEndDate(event.target.value);
    };

    const handleExpandClick = (saleId: number) => {
        setExpandedSale(expandedSale === saleId ? null : saleId);
    };

    const handleModalInfoOpen = (sale: SaleItemInfo) => {
        setSelectedSale(sale);
        setModalOpen(true);
    };

    const handleModalInfoClose = () => {
        setModalOpen(false);
        setSelectedSale(null);
    };


    const filteredSalesData = useMemo(() => {
        const normalizedSearchProduct = searchProduct.toLowerCase();
        const selectedCategories = new Set(categoryFilters);
        const hasDateRange = Boolean(startDate && endDate);
        const startTimestamp = hasDateRange ? new Date(startDate).getTime() : 0;
        const endTimestamp = hasDateRange ? new Date(endDate).getTime() : 0;
        const sortDirection = sortOrder === 'asc' ? 1 : -1;

        return salesData
            .filter((sale) => {
                // Перевіряємо назву продукту або набору
                const productOrGiftSetName = sale.product_name || sale.gift_set_name || '';
                const saleTimestamp = hasDateRange ? new Date(sale.sale_date).getTime() : 0;

                return (
                    productOrGiftSetName.toLowerCase().includes(normalizedSearchProduct) &&
                    sale.sale_date.includes(searchDate) &&
                    (selectedCategories.size === 0 ||
                        (sale.categories || []).some(category => selectedCategories.has(category.name))) &&
                    (!hasDateRange || (saleTimestamp >= startTimestamp && saleTimestamp <= endTimestamp))
                );
            })
            .sort((a, b) => {
                if (orderBy === 'product_name') {
                    const nameA = a.product_name || a.gift_set_name;
                    const nameB = b.product_name || b.gift_set_name;
                    return (nameA < nameB ? -1 : nameA > nameB ? 1 : 0) * sortDirection;
                }
                if (orderBy === 'total_price') {
                    const priceA = parseFloat(a.total_price);
                    const priceB = parseFloat(b.total_price);
                    return (priceA - priceB) * sortDirection;
                }
                if (orderBy === 'quantity_sold') {
                    return (a.quantity_sold - b.quantity_sold) * sortDirection;
                }
                return 0;
            });
    }, [salesData, searchProduct, searchDate, categoryFilters, startDate, endDate, orderBy, sortOrder]);

    const paginatedSalesData = useMemo(
        () => filteredSalesData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
        [filteredSalesData, page, rowsPerPage]
    );

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const getSaleIcon = (type: string) => {
        switch (type) {
            case "product":
                return (
                    <Tooltip title="Одиничний товар">
                        <ShoppingBag fontSize={"small"} color="primary"/>
                    </Tooltip>
                );
            case "product_with_packaging":
                return (
                    <Tooltip title="Товар з пакуванням">
                        <Inventory fontSize={"small"} color="secondary"/>
                    </Tooltip>
                );
            case "gift_set":
                return (
                    <Tooltip title="Подарунковий набір">
                        <CardGiftcard fontSize={"small"} color="success"/>
                    </Tooltip>
                );
            default:
                return (
                    <Tooltip title="Невідомий тип">
                        <ShoppingBag fontSize={"small"}/>
                    </Tooltip>
                );
        }
    };


    return (
        <div>
            <TablePagination
                rowsPerPageOptions={[5, 10, 25]}
                component="div"
                count={filteredSalesData.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
            />


            <div className="mobile-card-list">
                {paginatedSalesData.length ? paginatedSalesData.map((sale) => (
                    <Card key={sale.sale_history_id} variant="outlined">
                        <CardContent>
                            <Stack spacing={1}>
                                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{minWidth: 0}}>
                                        {getSaleIcon(sale.type)}
                                        <Typography fontWeight={700}>{sale.product_name || sale.gift_set_name}</Typography>
                                    </Stack>
                                    <Typography fontWeight={700} whiteSpace="nowrap">{sale.total_price} грн</Typography>
                                </Stack>
                                <Divider />
                                <Typography variant="body2">Покупець: {sale.customer?.name || sale.customer_name || 'Невідомо'}</Typography>
                                <Typography variant="body2">Собівартість: {sale.cost_price} грн</Typography>
                                <Typography variant="body2" color="success.main">Вигода: {sale.profit} грн</Typography>
                                <Typography variant="caption" color="text.secondary">{sale.sale_date}</Typography>
                                <Button size="small" startIcon={<Info />} onClick={() => handleModalInfoOpen(sale)}>Деталі продажу</Button>
                            </Stack>
                        </CardContent>
                    </Card>
                )) : <Typography color="text.secondary">Відсутня історія продажів</Typography>}
            </div>
            <div className="desktop-data-table">
            <TableContainer component={Paper} style={{marginTop: '20px'}}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <RenderHeaderCell>Тип</RenderHeaderCell>
                            <RenderHeaderCell sortOrder={'asc'} sortKey={'product_name'} orderBy={'product_name'}
                                              handleRequestSort={handleRequestSort}>
                                Назва
                            </RenderHeaderCell>
                            <RenderHeaderCell>Покупець</RenderHeaderCell>
                            <RenderHeaderCell>Сумма</RenderHeaderCell>
                            <RenderHeaderCell>Собівартість</RenderHeaderCell>
                            <RenderHeaderCell>Вигода</RenderHeaderCell>
                            <RenderHeaderCell>Дата</RenderHeaderCell>
                            <RenderHeaderCell>Дії</RenderHeaderCell>

                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginatedSalesData.length > 0 ? paginatedSalesData.map((sale) => (
                                <React.Fragment key={sale.sale_history_id}>
                                    <TableRow>
                                        <TableCell size={"small"}>{getSaleIcon(sale.type)}</TableCell>
                                        <TableCell
                                            size={"small"}>
                                             <Typography
                                                className={clsx("supplier_name")}
                                                title={sale.type === "product_with_packaging" && sale.packaging_details?.length > 0
                                            ? `${sale.product_name} + ${sale.packaging_details[0].packaging_name}`
                                            : sale.product_name}
                                                sx={{
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap'
                                                }}>
                                            {sale.type === "product_with_packaging" && sale.packaging_details?.length > 0
                                            ? `${sale.product_name} + ${sale.packaging_details[0].packaging_name}`
                                            : sale.product_name}
                                             </Typography>
                                        </TableCell>
                                        <TableCell>{sale.customer?.name || sale.customer_name || 'Невідомо'}</TableCell>
                                        <TableCell size={"small"}>{sale.total_price}</TableCell>
                                        <TableCell size={"small"}>{sale.cost_price}</TableCell>
                                        <TableCell size={"small"}>{sale.profit}</TableCell>
                                        <TableCell size={"small"}>{sale.sale_date}</TableCell>
                                        <TableCell>
                                            <IconButton onClick={() => handleExpandClick(sale.sale_history_id)}>
                                                <ExpandMore/>
                                            </IconButton>
                                            <IconButton onClick={() => handleModalInfoOpen(sale)}>
                                                <Tooltip title="Інформація">
                                                    <Info/>
                                                </Tooltip>
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                    {(expandedSale === sale.sale_history_id) && (sale.type === 'gift_set'
                                        ?
                                        <SaleGiftSetDetails sale={sale}/>
                                        :
                                        <SaleProductDetails sale={sale}/>)
                                    }
                                </React.Fragment>
                            )
                            )
                            :
                            <TableRow>
                                <TableCell colSpan={6}>
                                    <Typography variant="subtitle2">Відсутня історія продажів</Typography>
                                </TableCell>
                            </TableRow>
                        }
                    </TableBody>
                </Table>
            </TableContainer>
            </div>
            <TablePagination
                rowsPerPageOptions={[5, 10, 25]}
                component="div"
                count={filteredSalesData.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
            />
            {selectedSale && <SalesHistoryInfoModal handleModalInfoClose={handleModalInfoClose} modalOpen={modalOpen}
                                    selectedSale={selectedSale}/>}
        </div>
    );
};

export default SalesHistoryTable;
