// utils/api.ts
// ✅ 确保同时导入 paths
import { components, operations, paths } from './api-types';

interface CommonResponse<T> {
  ecode: components['schemas']['CommonResponse']['ecode'];
  msg: components['schemas']['CommonResponse']['msg'];
  Data?: T;
}

// 定义一个通用的请求选项接口，以支持不同 HTTP 方法的请求体类型
interface RequestOptions<TRequestBody = any> {
    urlPath: keyof paths; // 使用 api-types 中的路径
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    data?: TRequestBody;
    // ... 其他 wx.request 支持的参数，例如 header, success, fail, complete
}

export const request = <TResponseData, TRequestBody = any>(options: RequestOptions<TRequestBody>): Promise<CommonResponse<TResponseData>> => {
    const app = getApp(); // 获取全局 app 实例
    const baseUrl = app.globalData.apiUrl;

    return new Promise((resolve, reject) => {
        wx.request({
            // ✅ 显式转换为 string，解决 "symbol" 到 "string" 的隐式转换问题
            url: `${baseUrl}${String(options.urlPath)}`,
            method: options.method,
            header: {
                'Content-Type': 'application/json',
                // 如果需要认证，可以在这里添加 token
                // 'Authorization': `Bearer ${wx.getStorageSync('access_token')}`
            },
            data: options.data,
            success: (res: WechatMiniprogram.RequestSuccessCallbackResult) => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    // 假设所有成功的 API 响应都符合 CommonResponse 结构
                    resolve(res.data as CommonResponse<TResponseData>);
                } else {
                    // 处理非 2xx 状态码的错误
                    reject(new Error(`API Error: ${res.statusCode} - ${JSON.stringify(res.data)}`));
                }
            },
            // ✅ 如果更新类型定义后仍有问题，可以暂时使用 any 或 { errMsg: string }
            fail: (err: WechatMiniprogram.GeneralCallbackResult) => { // 使用 GeneralCallbackResult 或 Object
              console.error("网络请求失败:", err);
              reject(err);
          }
        });
    });
};

// 专门用于 Flask 验证的请求（因为它的 URL 和返回结构可能不同）
export const flaskVerifyRequest = (data: { Student_id: string; Student_name: string; Student_password: string; }): Promise<any> => {
    const app = getApp();
    const verifyUrl = app.globalData.flaskVerifyUrl;

    return new Promise((resolve, reject) => {
        wx.request({
            url: `${verifyUrl}/verify`,
            method: 'POST',
            header: {
                'Content-Type': 'application/json'
            },
            data: data,
            success: (res: WechatMiniprogram.RequestSuccessCallbackResult) => {
                resolve(res); // Flask 验证的返回结构可能更简单，直接返回 res
            },
            // ✅ 如果更新类型定义后仍有问题，可以暂时使用 any 或 { errMsg: string }
            fail: (err: WechatMiniprogram.GeneralCallbackResult) => { // 使用 GeneralCallbackResult 或 Object
              console.error("网络请求失败:", err);
              reject(err);
          }
        });
    });
};