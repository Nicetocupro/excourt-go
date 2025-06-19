const { request } = require('../../utils/api');

Page({
  data: {
    Student_id: '',
    sendCourtRequests: [], // 保存送场申请的记录
  },

  onLoad() {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        this.setData({ Student_id: res.data });
        this.loadSendCourtRequests();
      },
      fail: () => {
        wx.showToast({
          title: '未登录或学号未找到',
          icon: 'none'
        });
      }
    });
  },

  async loadSendCourtRequests() {
    if (!this.data.Student_id) {
      wx.showToast({
        title: '用户ID不存在',
        icon: 'none'
      });
      return;
    }

    try {
      const res = await request({
        urlPath: '/GetCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 50,
          from_self: false, // 获取别人发给我的请求
          status: ['pending', 'accepted', 'rejected']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const requests = res.Data.requests.map(item => {
          let statusColor = '#FFFFFF';
          if (item.status === 'accepted') {
            statusColor = '#D4EDDA'; // 绿色
          } else if (item.status === 'rejected') {
            statusColor = '#F8D7DA'; // 红色
          } else if (item.status === 'pending') {
            statusColor = '#FFF3CD'; // 黄色
          }

          return {
            Offer_uploader_court_id: item.target_court_id,
            Offer_responser_id: item.initiator_id,
            Student_name: '', // 假设后端不返回名字，前端无法获取
            statusColor,
            showOptions: false
          };
        });

        this.setData({ sendCourtRequests: requests });
      } else {
        wx.showToast({
          title: res.msg || '没有找到送场申请记录',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('加载失败:', err);
      wx.showToast({
        title: '请求失败，请稍后重试',
        icon: 'none'
      });
    }
  },

  toggleOptions(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const updatedRequests = this.data.sendCourtRequests.map(item => {
      if (item.Offer_uploader_court_id === id && item.Offer_responser_id === responser) {
        return { ...item, showOptions: !item.showOptions };
      }
      return item;
    });

    this.setData({ sendCourtRequests: updatedRequests });
  },

  async acceptRequest(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const requestItem = this.data.sendCourtRequests.find(
      item => item.Offer_uploader_court_id === id && item.Offer_responser_id === responser
    );

    if (!requestItem) {
      wx.showToast({ title: '请求记录未找到', icon: 'none' });
      return;
    }

    try {
      const res = await request({
        urlPath: '/RespondCourtOffer',
        method: 'POST',
        data: {
          offer_request_id: requestItem.Offer_uploader_court_id,
          accept: true
        }
      });

      if (res.ecode === 0) {
        this.loadSendCourtRequests();
        wx.showToast({ title: '已同意申请', icon: 'success' });
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('同意失败:', err);
      wx.showToast({ title: '操作失败，请稍后重试', icon: 'none' });
    }
  },

  async rejectRequest(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const requestItem = this.data.sendCourtRequests.find(
      item => item.Offer_uploader_court_id === id && item.Offer_responser_id === responser
    );

    if (!requestItem) {
      wx.showToast({ title: '请求记录未找到', icon: 'none' });
      return;
    }

    try {
      const res = await request({
        urlPath: '/RespondCourtOffer',
        method: 'POST',
        data: {
          offer_request_id: requestItem.Offer_uploader_court_id,
          accept: false
        }
      });

      if (res.ecode === 0) {
        this.loadSendCourtRequests();
        wx.showToast({ title: '已拒绝申请', icon: 'success' });
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('拒绝失败:', err);
      wx.showToast({ title: '操作失败，请稍后重试', icon: 'none' });
    }
  },

  async goToChat(e) {
    const courtId = e.currentTarget.dataset.id;
    const responserId = e.currentTarget.dataset.responser;

    try {
      const res = await request({
        urlPath: '/CreateChat',
        method: 'POST',
        data: {
          chatter1_id: this.data.Student_id,
          chatter2_id: responserId
        }
      });

      if (res.ecode === 0) {
        wx.navigateTo({
          url: `/pages/5-conversation/conversation?sender_id=${this.data.Student_id}&receiver_id=${responserId}`
        });
      } else {
        wx.showToast({ title: res.msg || '创建聊天失败', icon: 'none' });
      }
    } catch (err) {
      console.error('发送消息失败:', err);
      wx.showToast({ title: '创建聊天失败，请稍后重试', icon: 'none' });
    }
  }
});