// pages/teamUp/teamUp.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    uploader_id: '',
    courtId: '',
    timeId: '',
    dateString: '',
    // 其他数据...
  },

  onLoad(options) {
    this.setData({
      courtId: options.Court_id || '',
    });
    console.log(this.data.courtId);
  },

  publishCourt: function () {
    wx.navigateTo({
      url: `/pages/3-publishCourt/publishCourt?courtId=${this.data.courtId}&timeId=${this.data.timeId}&dateString=${encodeURIComponent(this.data.dateString)}`
    });
  },

  applyCourt: function () {
    wx.showModal({
      title: '确认操作',
      content: '您确定要发布换场吗？',
      showCancel: true,
      cancelText: '取消',
      confirmText: '确认',
      success: (res) => {
        if (res.confirm) {
          console.log('用户确认发布换场');
          this.publishCourtChange();
        } else {
          console.log('用户取消了发布换场');
        }
      },
      fail: (err) => {
        console.error('弹窗调用失败', err);
      }
    });
  },

  offerCourts: function () {
    wx.showModal({
      title: '确认操作',
      content: '您确定要发布送场吗？',
      showCancel: true,
      cancelText: '取消',
      confirmText: '确认',
      success: (res) => {
        if (res.confirm) {
          console.log('用户确认发布送场');
          this.offerCourt();
        } else {
          console.log('用户取消了发布送场');
        }
      },
      fail: (err) => {
        console.error('弹窗调用失败', err);
      }
    });
  },

  async publishCourtChange() {
    try {
      const storageRes = await wx.getStorageSync({ key: 'student_id' });
      const uploader_id = storageRes.data;
      console.log('学生ID:', uploader_id);
      console.log('场地ID:', this.data.courtId);

      const res = await request({
        urlPath: '/ExchangeCourt', // 对应 OpenAPI 中的 /ExchangeCourt
        method: 'POST',
        data: {
          ex_court_id: this.data.courtId, // 交换的场地ID
          court_id: this.data.courtId    // 用于交换的场地ID（示例中假设为相同ID）
        }
      });

      if (res.ecode === 0) {
        wx.showToast({
          title: '换场请求已发起',
          icon: 'success',
          duration: 2000
        });
        console.log('换场成功，场地ID:', this.data.courtId);
      } else if (res.ecode === 400) {
        wx.showToast({
          title: '您已发布过该场地的上传请求',
          icon: 'none',
          duration: 2000
        });
      } else {
        wx.showToast({
          title: res.msg || '换场请求失败',
          icon: 'none'
        });
      }
    } catch (err) {
      wx.showToast({
        title: '网络错误，请稍后再试',
        icon: 'none'
      });
      console.error('请求失败:', err);
    }
  },

  async offerCourt() {
    try {
      const storageRes = await wx.getStorageSync({ key: 'student_id' });
      const uploader_id = storageRes.data;
      console.log('学生ID:', uploader_id);
      console.log('场地ID:', this.data.courtId);

      const res = await request({
        urlPath: '/GrabForSendCourt', // 对应 OpenAPI 中的 /GrabForSendCourt
        method: 'POST',
        data: {
          court_id: this.data.courtId // 要获取的赠送场地ID
        }
      });

      if (res.ecode === 0) {
        wx.showToast({
          title: '送场请求已发起',
          icon: 'success',
          duration: 2000
        });
        console.log('送场成功，场地ID:', this.data.courtId);
      } else if (res.ecode === 400) {
        wx.showToast({
          title: '您已发布过该场地的上传请求',
          icon: 'none',
          duration: 2000
        });
      } else {
        wx.showToast({
          title: res.msg || '送场请求失败',
          icon: 'none'
        });
      }
    } catch (err) {
      wx.showToast({
        title: '网络错误，请稍后再试',
        icon: 'none'
      });
      console.error('请求失败:', err);
    }
  },

  handleCourts: function () {
    wx.navigateTo({
      url: `/pages/3-handleCourts/handleCourts?courtId=${this.data.courtId}&timeId=${this.data.timeId}&dateString=${encodeURIComponent(this.data.dateString)}`
    });
  },

  evaluateTeam: function () {
    wx.showModal({
      title: '撤销预约',
      content: '是否撤销预约？',
      success(res) {
        if (res.confirm) {
          wx.showToast({
            title: '撤销成功',
            icon: 'none'
          });
        } else {
          wx.showToast({
            title: '取消撤销',
            icon: 'none'
          });
        }
      }
    });
  },

  evaluate: function () {
    wx.navigateTo({
      url: `/pages/evaluate/evaluate?courtId=${this.data.courtId}&timeId=${this.data.timeId}&dateString=${encodeURIComponent(this.data.dateString)}`
    });
  }
});