// pages/Login/Login.js
// 引入通用请求函数
const { request } = require('../../utils/api.js'); // 根据您的文件结构调整路径

Page({
  data: {
      student_id: '', // 绑定输入框的学号数据
      password: ''    // 绑定输入框的密码数据
  },

  // 学号输入框数据绑定
  bindUsernameInput: function(e) {
      this.setData({
          student_id: e.detail.value
      });
  },

  // 密码输入框数据绑定
  bindPasswordInput: function(e) {
      this.setData({
          password: e.detail.value
      });
  },

  // 登录按钮点击事件
  bindLogin: async function() { // 使用 async 函数简化异步操作
    if (this.data.student_id === '' || this.data.password === '') {
        wx.showToast({
            title: '学号或密码不能为空',
            icon: 'none'
        });
        return;
    }

    // 构建请求体数据，对应 StudentLoginReq 结构
    const loginReqData = {
        id: this.data.student_id,
        password: this.data.password
    };

    try {
        // 调用通用的 request 函数
        const res = await request({
            urlPath: '/LoginStudent', // 对应 OpenAPI 中的路径
            method: 'POST',
            data: loginReqData
        });

        // 假设 res.data 结构符合 CommonResponse，且 Data 字段包含 StudentLoginResp
        if (res.ecode === 0 && res.Data && res.Data.access_token) {
            wx.showToast({
                title: '登录成功',
                icon: 'success'
            });

            // 存储 JWT 访问令牌
            wx.setStorageSync('access_token', res.Data.access_token);
            // 这里根据您的原始代码，还需要存储 student_id 和 student_name。
            // 假设 LoginStudent 接口的 Data 返回中包含这些信息，如果不是，您可能需要调整后端接口。
            // 目前 api-types.ts 中的 StudentLoginResp 只有 access_token，没有 id 和 name。
            // 这一点您需要和后端确认，或者如果后端不返回，您可能需要自行从请求数据中获取或再次请求用户详情。
            // 为了保持与您原代码一致，如果后端不返回，下面的存储可能会失败。
            // 如果后端 LoginStudent 接口返回了 student_id 和 student_name:
            if (res.Data.student_id) { // 假设后端返回了 student_id
                 wx.setStorageSync('student_id', res.Data.student_id);
            } else {
                 // 如果后端不返回 student_id，可以考虑从用户输入中获取
                 wx.setStorageSync('student_id', this.data.student_id);
            }

            if (res.Data.student_name) { // 假设后端返回了 student_name
                 wx.setStorageSync('student_name', res.Data.student_name);
            } else {
                 // 如果后端不返回 student_name，您可能需要在登录成功后调用一个获取用户信息的接口
                 console.warn("后端登录接口未返回 student_name, 请考虑获取用户详情");
            }

            // 跳转到首页
            wx.switchTab({ url: '/pages/index/index' });
        } else {
            // 根据 ecode 和 msg 进行错误提示
            let errorMessage = res.msg || '登录失败';
            if (res.ecode === 404) { // 假设 404 表示学号不存在
                errorMessage = '学号不存在，请检查后重试';
            } else if (res.ecode === 401) { // 假设 401 表示密码错误
                errorMessage = '密码错误，请重新输入';
            }
            wx.showToast({
                title: errorMessage,
                icon: 'none'
            });
        }
    } catch (err) {
        console.error("登录请求失败:", err);
        wx.showToast({
            title: '网络错误，请稍后再试',
            icon: 'none'
        });
    }
  },

  goToRegister: function() {
      wx.navigateTo({
          url: '/pages/6-register/register'
      });
  }
});