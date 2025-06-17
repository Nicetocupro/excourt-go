// pages/register/register.js
import { request } from '../../utils/api'; // 只导入 request

Page({
  data: {
    student_id: '',
    student_name: '',
    nick_name: '',
    student_phone: '',
    password: '',
  },

  bindStudentIdInput: function (e) {
    this.setData({ student_id: e.detail.value });
  },
  bindStudentNameInput: function (e) {
    this.setData({ student_name: e.detail.value });
  },
  bindNickNameInput: function (e) {
    this.setData({ nick_name: e.detail.value });
  },
  bindStudentPhoneInput: function (e) {
    this.setData({ student_phone: e.detail.value });
  },
  bindPasswordInput: function (e) {
    this.setData({ password: e.detail.value });
  },

  bindRegister: async function () {
    const { student_id, student_name, nick_name, student_phone, password } = this.data;

    if (!student_id || !student_name || !nick_name || !password) {
      wx.showToast({
        title: '学号、姓名、昵称和密码不能为空',
        icon: 'none',
        duration: 2000,
      });
      return;
    }

    const registerReqData = {
      id: student_id,
      name: student_name,
      nickname: nick_name,
      phone: student_phone || undefined,
      password: password,
    };

    try {
      const res = await request({
        urlPath: '/RegisterStudent',
        method: 'POST',
        data: registerReqData,
      });

      if (res.ecode === 0 && res.Data?.status) {
        wx.showToast({
          title: '注册成功',
          icon: 'success',
          duration: 2000,
        });
        wx.navigateTo({ url: '/pages/6-login/Login' });
      } else {
        wx.showToast({
          title: `注册失败: ${res.msg}`,
          icon: 'error',
          duration: 2000,
        });
      }
    } catch (err) {
      console.error('注册请求失败:', err);
      wx.showToast({
        title: '网络请求失败，请稍后再试',
        icon: 'error',
        duration: 2000,
      });
    }
  },
});