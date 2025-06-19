// pages/4-misclaim/misclaim.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    itemName: '',
    description: '',
    contactInfo: '',
    student_id: ''
  },

  onLoad() {
    // 从本地缓存获取学生ID
    const student_id = wx.getStorageSync('student_id');
    if (student_id) {
      this.setData({ student_id });
    } else {
      wx.showToast({ title: '未登录，请先登录', icon: 'none' });
    }
  },

  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({
      [field]: e.detail.value
    });
  },

  async submitMisclaim() {
    const { itemName, description, contactInfo, student_id } = this.data;

    if (!itemName || !contactInfo || !student_id) {
      wx.showToast({
        title: '请填写必填项',
        icon: 'none'
      });
      return;
    }

    try {
      const res = await request({
        urlPath: '/CreateLostAndFound',
        method: 'POST',
        data: {
          owner_id: student_id,
          title: itemName,
          description: description,
          contact_info: contactInfo,
          image: '' // 可选字段，如需上传图片可后续扩展
        }
      });

      if (res.ecode === 0 && res.Data?.status) {
        wx.showToast({
          title: '提交成功',
          icon: 'success'
        });

        // 重置表单
        this.setData({
          itemName: '',
          description: '',
          contactInfo: ''
        });
      } else {
        wx.showToast({
          title: '提交失败，请稍后再试',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error("提交失物招领失败:", err);
      wx.showToast({
        title: '网络异常，请检查连接',
        icon: 'none'
      });
    }
  }
});