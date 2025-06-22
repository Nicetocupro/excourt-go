// pages/accept-offer/accept-offer.js
Page({
  data: {
    // 场地信息
    courtInfo: {
      id: '',           // 场地ID (court-2023-06-15-8-1)
      name: '',         // 场地名称
      date: '',         // 格式化后的日期 (2023年06月15日)
      timeSlot: '',      // 时间段 (9:00 - 10:00)
      ownerName: '',     // 拥有者姓名
      school: ''         // 学校
    },
    // 用户信息
    userInfo: {
      myId: '',         // 当前用户ID
      ownerId: ''       // 场地拥有者ID
    },
    loading: false      // 加载状态
  },

  async onLoad(options) {
    try {
      // 1. 获取本地存储的用户ID
      const myId = wx.getStorageSync('student_id');
      if (!myId) throw new Error('未登录');

      // 2. 解析路由参数
      this.parseRouteParams(options, myId);

      // 3. 获取场地拥有者信息
      await this.fetchCourtOwner();
      
    } catch (err) {
      wx.showToast({ title: err.message || '初始化失败', icon: 'none' });
    }
  },

  // 解析路由参数并初始化数据
  parseRouteParams(options, myId) {
    const { courtid, courtname, ownername, schoolname, timeid, date } = options;
    
    this.setData({
      'userInfo.myId': myId,
      'courtInfo.id': courtid,
      'courtInfo.name': courtname || '未知场地',
      'courtInfo.ownerName': ownername || '未知用户',
      'courtInfo.school': schoolname || '未知学校',
      'courtInfo.timeSlot': this.formatTimeSlot(timeid),
      'courtInfo.date': this.formatDate(courtid) // 从courtid解析日期
    });
  },

  // 格式化时间段 (8 -> "9:00 - 10:00")
  formatTimeSlot(timeId) {
    const startHour = Number(timeId) + 9;
    return `${startHour}:00 - ${startHour + 1}:00`;
  },

  // 从courtid解析日期 (court-2023-06-15-8-1 -> "2023年06月15日")
  formatDate(courtId) {
    if (!courtId) return '';
    const parts = courtId.split('-');
    if (parts.length >= 4) {
      return `${parts[1]}年${parts[2]}月${parts[3]}日`;
    }
    return courtId;
  },

  // 获取场地拥有者ID
  async fetchCourtOwner() {
    this.setData({ loading: true });
    
    try {
      const { request } = await import('../../utils/api');
      const res = await request({
        urlPath: '/GetCourtOwner',
        method: 'POST',
        data: { court_id: this.data.courtInfo.id }
      });

      if (res.ecode === 0 && res.Data?.owner_id) {
        this.setData({ 'userInfo.ownerId': res.Data.owner_id });
        await this.acceptOffer();
      } else {
        throw new Error(res.msg || '获取拥有者信息失败');
      }
    } catch (err) {
      wx.showToast({ title: err.message, icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 接受场地赠送
  async acceptOffer() {
    try {
      const { request } = await import('../../utils/api');
      const res = await request({
        urlPath: '/AcceptCourtOffer',
        method: 'POST',
        data: {
          student_id: this.data.userInfo.myId,
          court_id: this.data.courtInfo.id
        }
      });

      if (res.ecode !== 0) {
        throw new Error(res.msg || '接受场地失败');
      }
      wx.showToast({ title: '接受成功', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err.message, icon: 'none' });
    }
  },

  // 跳转到聊天页面
  async navigateToChat() {
    try {
      const { request } = await import('../../utils/api');
      
      // 1. 发送初始消息
      const message = `您好，我想接受您赠送的${this.data.courtInfo.name}场地（${this.data.courtInfo.date} ${this.data.courtInfo.timeSlot}）`;
      await request({
        urlPath: '/SendMessage',
        method: 'POST',
        data: {
          chat_id: `${this.data.userInfo.myId}-${this.data.userInfo.ownerId}`,
          sender_id: this.data.userInfo.myId,
          content: message,
          content_type: 0 // 文本消息
        }
      });

      // 2. 跳转聊天页
      wx.navigateTo({
        url: `/pages/5-conversation/conversation?sender_id=${this.data.userInfo.myId}&receiver_id=${this.data.userInfo.ownerId}`
      });
      
    } catch (err) {
      wx.showToast({ title: '发起聊天失败', icon: 'none' });
    }
  }
});