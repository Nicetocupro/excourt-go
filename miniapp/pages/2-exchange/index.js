const { request } = require('../../utils/api.js');

Page({
  data: {
    courtList: [],
    student_id: '',
    court_id: '',
    statColor: {
      '接受送场': '#FFCC00',
      '组队拼场': '#CC99CC',
      '我的场地': '#99CCFF',
      '交换场地': '#FF9999'
    }
  },

  // 页面加载时获取用户的 student_id 并请求后端
  onLoad: async function (ops) {
    this.setData({ court_id: ops.Court_id });
    console.log(this.data.court_id);

    try {
      const res = await wx.getStorageSync({ key: 'student_id' });
      const my_id = res.data;
      this.setData({ student_id: my_id });
      await this.fetchAvailableCourts(my_id);
      console.log(this.data.courtList);
    } catch (err) {
      wx.showToast({
        title: '未找到用户信息，请重新登录',
        icon: 'none',
        duration: 2000
      });
    }
  },

  // 请求可用的场地数据（使用 ListCourts 接口）
  fetchAvailableCourts: async function (my_id) {
    try {
      const res = await request({
        urlPath: '/ListCourts', // 替换为 OpenAPI 中定义的路径
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          all_student: false // 仅获取当前学生数据
        }
      });

      if (res.ecode === 0 && res.Data?.courts) {
        const courts = res.Data.courts.map(court => this.formatCourtId(court));
        this.setData({ courtList: courts });
        console.log('可用场地列表:', courts);
      } else {
        wx.showToast({
          title: res.msg || '没有找到可用的场地',
          icon: 'none',
          duration: 2000
        });
      }
    } catch (err) {
      wx.showToast({
        title: '获取数据失败，请稍后再试',
        icon: 'none',
        duration: 2000
      });
      console.error("获取可用场地失败:", err);
    }
  },

  // 格式化 court_id 显示为更友好的格式
  formatCourtId: function (court) {
    const parts = court.id.split('-');
    if (parts.length !== 6) return court;

    const campus = parts[0];  // 校区
    const year = parts[1];    // 年
    const month = parts[2];   // 月
    const day = parts[3];     // 日
    const timeSlot = parts[4]; // 时间段（0-12）
    const courtNumber = parts[5]; // 场地号（0-5）

    const timeSlots = [
      "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00",
      "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"
    ];

    const formattedTime = timeSlots[Number(timeSlot)];
    const formattedCourtNumber = Number(courtNumber) + 1;

    return {
      court_info: `${campus}校区 场地${formattedCourtNumber}\n${month}月${day}日 ${formattedTime}-${timeSlots[Number(timeSlot)+1]}`,
      court_id: court.id,
      selected: false
    };
  },

  // 处理点击某一场地记录
  onCourtItemTap: function (e) {
    const index = e.currentTarget.dataset.index;
    const courtList = this.data.courtList.map((item, i) => ({
      ...item,
      selected: i === index
    }));
    this.setData({ courtList });
  },

  // 发布换场请求（使用 ExchangeCourt 接口）
  onSubmitRequest: async function () {
    const selectedCourt = this.data.courtList.find(item => item.selected);

    if (!selectedCourt) {
      wx.showToast({
        title: '请选择一个场次',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    try {
      const res = await request({
        urlPath: '/ExchangeCourt', // 替换为 OpenAPI 中定义的路径
        method: 'POST',
        data: {
          ex_court_id: this.data.court_id, // 想要交换的场地ID
          court_id: selectedCourt.court_id  // 用于交换的场地ID
        }
      });

      if (res.ecode === 0) {
        wx.showToast({
          title: '换场请求已提交',
          icon: 'success',
          duration: 2000
        });
        console.log('换场请求已提交:', res.Data);
      } else {
        wx.showToast({
          title: res.msg || '请求失败',
          icon: 'none',
          duration: 2000
        });
      }
    } catch (err) {
      wx.showToast({
        title: '请求失败，请稍后再试',
        icon: 'none',
        duration: 2000
      });
      console.error("提交换场请求失败:", err);
    }
  }
});