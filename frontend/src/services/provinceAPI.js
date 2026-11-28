import axios from "axios";
import provincesFallback from "../data/provincesFallback.json";

const PROVINCE_API_BASE_URL = "https://provinces.open-api.vn/api/v1";
const PROVINCE_REQUEST_TIMEOUT_MS = 5000;
const PROVINCES_CACHE_KEY = "coffeebot_provinces_cache_v1";
const PROVINCES_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const provinceHttp = axios.create({
  baseURL: PROVINCE_API_BASE_URL,
  timeout: PROVINCE_REQUEST_TIMEOUT_MS,
});

let memoryProvinces = null;
const memoryDistricts = new Map();
const memoryWards = new Map();

const readStoredProvinces = () => {
  try {
    const raw = localStorage.getItem(PROVINCES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.data) ||
      parsed.data.length === 0 ||
      Date.now() - Number(parsed.cachedAt || 0) > PROVINCES_CACHE_TTL_MS
    ) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
};

const writeStoredProvinces = (provinces) => {
  try {
    localStorage.setItem(
      PROVINCES_CACHE_KEY,
      JSON.stringify({ cachedAt: Date.now(), data: provinces }),
    );
  } catch {
    // Bỏ qua lỗi quota hoặc private mode của localStorage
  }
};

/**
 * Lấy danh sách tất cả tỉnh/thành phố Việt Nam (có cache & fallback 63 tỉnh).
 * @returns {Promise<Array<{code: number, name: string}>>}
 */
export const getAllProvinces = async () => {
  if (Array.isArray(memoryProvinces) && memoryProvinces.length > 0) {
    return memoryProvinces;
  }

  const cached = readStoredProvinces();
  if (cached) {
    memoryProvinces = cached;
    return cached;
  }

  try {
    const response = await provinceHttp.get("/p/");
    const data = Array.isArray(response?.data) ? response.data : [];
    if (data.length > 0) {
      memoryProvinces = data;
      writeStoredProvinces(data);
      return data;
    }
    return provincesFallback;
  } catch (error) {
    console.error("Error fetching provinces, using fallback list:", error);
    return provincesFallback;
  }
};

/**
 * Lấy danh sách quận/huyện theo mã tỉnh (có timeout và cache trong phiên).
 * @param {number|string} provinceCode - Mã tỉnh
 * @returns {Promise<Object>} Thông tin tỉnh và danh sách quận/huyện
 */
export const getDistrictsByProvince = async (provinceCode) => {
  const key = String(provinceCode || "");
  if (memoryDistricts.has(key)) {
    return memoryDistricts.get(key);
  }

  try {
    const response = await provinceHttp.get(`/p/${provinceCode}?depth=2`);
    if (response?.data) {
      memoryDistricts.set(key, response.data);
    }
    return response.data;
  } catch (error) {
    console.error("Error fetching districts:", error);
    throw error;
  }
};

/**
 * Lấy danh sách phường/xã theo mã quận/huyện (có timeout và cache trong phiên).
 * @param {number|string} districtCode - Mã quận/huyện
 * @returns {Promise<Object>} Thông tin quận và danh sách phường/xã
 */
export const getWardsByDistrict = async (districtCode) => {
  const key = String(districtCode || "");
  if (memoryWards.has(key)) {
    return memoryWards.get(key);
  }

  try {
    const response = await provinceHttp.get(`/d/${districtCode}?depth=2`);
    if (response?.data) {
      memoryWards.set(key, response.data);
    }
    return response.data;
  } catch (error) {
    console.error("Error fetching wards:", error);
    throw error;
  }
};

const provinceAPI = {
  getAllProvinces,
  getDistrictsByProvince,
  getWardsByDistrict,
};

export default provinceAPI;
