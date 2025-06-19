// pages/3-publishCourt/publishCourt.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    campusArray: ['嘉定', '四平', '沪西', '彰武'],
    courtNumberArray: ['1号', '2号', '3号', '4号', '5号'],
    maxParticipantsArray: ['1', '2', '3', '4'],
    timeArray: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    selectedCampus: '请选择校区',
    selectedCourtNumber: '请选择场地号',
    selectedMaxParticipants: '最多加入人数',
    selectedStartDate: '选择起始日期',
    selectedStartTime: '选择起始时间',
    selectedEndDate: '选择结束日期',
    selectedEndTime: '选择结束时间',
    student_id: '',
    Max_num: '',
    courtId: null,
    timeId: null,
    dateString: ''
  },

  onLoad(options) {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        this.setData({ student_id: res.data });
        this.setData({
          courtId: options.courtId,
          dateString: decodeURIComponent(options.dateString || ''),
          selectedCourtNumber: this.data.courtNumberArray[this.data.courtId] || '请选择场地号',
          selectedStartTime: this.data.timeArray[this.data.timeId] || '选择起始时间',
          selectedStartDate: this.data.dateString
        });
        console.log(this.data.student_id);
        console.log(this.data.courtId);
      },
      fail: () => {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      }
    });
  },

  uploadQRCode: function () {
    wx.showToast({
      title: '二维码上传功能待开发',
      icon: 'none'
    });
  },

  bindMaxParticipantsChange: function (e) {
    this.data.Max_num = this.data.maxParticipantsArray[e.detail.value];
    console.log(this.data.Max_num);
  },

  async submitForm(e) {
    if (!this.data.Max_num) {
      wx.showToast({
        title: '请先选择最大加入人数',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    try {
      const res = await request({
        urlPath: '/CreateCourtOffer', // 假设存在此路径（需后端支持）
        method: 'POST',
        data: {
          Student_id: this.data.student_id,
          Court_id: this.data.courtId,
          Max_num: this.data.Max_num
        }
      });

      if (res.ecode === 402) {
        wx.showToast({
          title: '您已发布过该场地的上传请求',
          icon: 'none',
          duration: 2000
        });
      } else if (res.ecode === 0) {
        wx.showToast({
          title: '发布拼场成功',
          icon: 'success',
          duration: 2000,
          success: () => {
            setTimeout(() => {
              wx.navigateBack();
            }, 2000);
          }
        });
      } else {
        wx.showToast({
          title: '发布失败，请稍后重试',
          icon: 'none',
          duration: 2000
        });
      }
    } catch (err) {
      wx.showToast({
        title: '请求失败，请检查网络连接',
        icon: 'none',
        duration: 2000
      });
      console.error("提交拼场请求失败:", err);
    }
  }
});