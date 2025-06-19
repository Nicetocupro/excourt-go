const { request } = require('../../utils/api');

Page({
  data: {
    Lost_uploader_id: '',
    itemName: '',
    itemDescription: '',
    LostTime: '',
    lostLocation: '',
    Url: '',
    contactInfo: ''
  },

  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({
      [field]: e.detail.value
    });
  },

  onDateChange(e) {
    this.setData({
      LostTime: e.detail.value
    });
  },

  uploadImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      camera: 'back',
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        wx.showLoading({
          title: '正在上传图片',
          mask: true
        });
        this.uploadIma(tempFilePath);
      }
    });
  },
  uploadIma(fp) {
    wx.uploadFile({
      filePath: fp,
      name: 'photo',
      url: 'http://123.60.86.239:8000/upload/lostfind',
      success: (res) => {
        wx.hideLoading();
        try {
          const jo = JSON.parse(res.data);
          this.setData({ Url: jo.profilename });
        } catch (e) {
          wx.showToast({ title: '图片解析失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },

  submitLostItem() {
    const { itemName, itemDescription, LostTime, lostLocation, Url, contactInfo } = this.data;

    // 必填项校验
    if (!itemName || !contactInfo || !LostTime || !lostLocation) {
      wx.showToast({ title: '请填写所有必填项', icon: 'none' });
      return;
    }

    wx.getStorage({
      key: 'student_id',
      success: async (res) => {
        const ownerId = res.data;
        try {
          const response = await request({
            urlPath: '/CreateLostAndFound',
            method: 'POST',
            data: {
              owner_id: ownerId,
              title: itemName,
              description: itemDescription,
              contact_info: contactInfo,
              image: Url || ''
            }
          });

          if (response.ecode === 0) {
            wx.showToast({ title: '发布成功', icon: 'success' });
            setTimeout(() => {
              wx.navigateBack({ delta: 1 });
            }, 1000);
          } else {
            wx.showToast({ title: response.msg || '发布失败', icon: 'none' });
          }
        } catch (err) {
          console.error('提交失物信息失败:', err);
          wx.showToast({ title: '网络错误，请稍后再试', icon: 'none' });
        }
      },
      fail: () => {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      }
    });
  }
});