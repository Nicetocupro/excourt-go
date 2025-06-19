// pages/reservation/reservation.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    dates: []
  },

  onLoad: function () {
    this.loadTimeSlots();
  },

  // 加载时间段信息
  loadTimeSlots: function () {
    const today = new Date();
    const slotsData = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateString = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
      const timeSlots = this.generateTimeSlots(date);
      slotsData.push({ date: dateString, timeSlots });
    }

    this.setData({ dates: slotsData });
  },

  generateTimeSlots: function (date) {
    const slots = [];
    const day = date.getDay();
    const startHour = (day === 0 || day === 6) ? 9 : 8; // 周末9点，工作日8点
    const endHour = 21;

    for (let hour = startHour; hour <= endHour; hour++) {
      const time = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()} ${hour}:00`;
      let statusClass;

      if (date.toDateString() === new Date().toDateString()) {
        statusClass = 'green'; // 今天可预约
      } else if (date.toDateString() === new Date(Date.now() + 86400000).toDateString()) {
        statusClass = 'red'; // 明天人满
      } else {
        statusClass = 'gray'; // 其余时间段未发布
      }

      slots.push({ time, status: statusClass });
    }

    return slots;
  },

  // 处理点击时间段
  handleSlotClick: function (e) {
    const slot = e.currentTarget.dataset.slot;
    const status = e.currentTarget.dataset.status;

    if (status === 'green') {
      wx.showModal({
        title: '预约确认',
        content: '确认预约该时间段吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.sendReservation(slot); // 发送预约请求
          }
        }
      });
    } else {
      wx.showToast({
        title: '不可预约',
        icon: 'none'
      });
    }
  },

  // 发送预约请求
  sendReservation: async function (slot) {
    try {
      // 解析时间格式（假设 slot.time 格式为 "YYYY-MM-DD HH:00"）
      const [dateStr, timeStr] = slot.time.split(' ');
      const [year, month, day] = dateStr.split('-');
      const hour = parseInt(timeStr.split(':')[0]);

      // 构建请求体数据（适配 UploadCourtReq 类型）
      const uploadCourtData = {
        campus: "JiaDing", // 假设固定为嘉定校区
        date: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, // 严格格式 YYYY-MM-DD
        time: hour, // 时间段（0-12）
        for_send: false // 非赠送场地
      };

      // 调用通用 request 函数
      const res = await request({
        urlPath: '/UploadCourt', // 对应 OpenAPI 中的路径
        method: 'POST',
        data: uploadCourtData
      });

      // 处理响应
      if (res.ecode === 0) {
        wx.showToast({
          title: '预约成功',
          icon: 'success',
          duration: 2000
        });

        // 返回组队界面
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      } else {
        wx.showToast({
          title: res.msg || '预约失败，请重试',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error("预约请求失败:", err);
      wx.showToast({
        title: '网络错误，请稍后再试',
        icon: 'none'
      });
    }
  },

  // 返回按钮
  goBack: function () {
    wx.navigateBack();
  }
});