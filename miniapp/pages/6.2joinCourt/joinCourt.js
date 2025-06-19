const { request } = require('../../utils/api');

Page({
  data: {
    Student_id: '',
    joinCourtRequests: [], // 保存拼场申请的记录
  },

  onLoad() {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        this.setData({ Student_id: res.data });
        this.loadJoinCourtRequests();
      },
      fail: () => {
        wx.showToast({
          title: '未登录或学号未找到',
          icon: 'none'
        });
      }
    });
  },

  async loadJoinCourtRequests() {
    if (!this.data.Student_id) {
      wx.showToast({
        title: '用户ID不存在',
        icon: 'none'
      });
      return;
    }

    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: false, // 表示获取别人发给我的拼场请求
          status: ['pending']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const requests = res.Data.requests.map(item => {
          let statusColor = '#FFFFFF';
          if (item.status === 'accepted') {
            statusColor = '#D4EDDA';
          } else if (item.status === 'rejected') {
            statusColor = '#F8D7DA';
          } else if (item.status === 'pending') {
            statusColor = '#FFF3CD';
          }

          return {
            id: item.id,
            Teamup_court_id: item.target_court_id,
            Teamup_requester_id: item.initiator_id,
            state: item.status,
            statusColor,
            showOptions: false
          };
        });

        this.setData({
          joinCourtRequests: requests
        });
      } else {
        wx.showToast({
          title: res.msg || '没有找到拼场申请记录',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('加载拼场请求失败:', err);
      wx.showToast({
        title: '请求失败，请稍后重试',
        icon: 'none'
      });
    }
  },

  toggleOptions(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const updatedRequests = this.data.joinCourtRequests.map(item => {
      if (item.Teamup_court_id === id && item.Teamup_requester_id === responser) {
        return { ...item, showOptions: !item.showOptions };
      }
      return item;
    });

    this.setData({ joinCourtRequests: updatedRequests });
  },

  async acceptRequest(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const requestItem = this.data.joinCourtRequests.find(
      item => item.Teamup_court_id === id && item.Teamup_requester_id === responser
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
          offer_request_id: requestItem.id,
          accept: true
        }
      });

      if (res.ecode === 0) {
        this.loadJoinCourtRequests();
        wx.showToast({ title: '已同意申请', icon: 'success' });
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('同意申请失败:', err);
      wx.showToast({ title: '操作失败，请稍后重试', icon: 'none' });
    }
  },

  async rejectRequest(e) {
    const id = e.currentTarget.dataset.id;
    const responser = e.currentTarget.dataset.responser;

    const requestItem = this.data.joinCourtRequests.find(
      item => item.Teamup_court_id === id && item.Teamup_requester_id === responser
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
          offer_request_id: requestItem.id,
          accept: false
        }
      });

      if (res.ecode === 0) {
        this.loadJoinCourtRequests();
        wx.showToast({ title: '已拒绝申请', icon: 'success' });
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('拒绝申请失败:', err);
      wx.showToast({ title: '操作失败，请稍后重试', icon: 'none' });
    }
  },

  async goToChat(e) {
    const courtId = e.currentTarget.dataset.id;
    const responserId = e.currentTarget.dataset.responser;

    try {
      // 创建聊天会话
      const createChatRes = await request({
        urlPath: '/CreateChat',
        method: 'POST',
        data: {
          chatter1_id: this.data.Student_id,
          chatter2_id: responserId
        }
      });

      if (createChatRes.ecode !== 0) {
        wx.showToast({ title: createChatRes.msg, icon: 'none' });
        return;
      }

      // 发送欢迎消息
      const sendMsgRes = await request({
        urlPath: '/SendMessage',
        method: 'POST',
        data: {
          chat_id: createChatRes.Data.chat_id, // 假设 CreateChatResp 返回 chat_id
          sender_id: this.data.Student_id,
          content: `球友你好！听说你想要和我一起在${courtId}打球？`,
          content_type: 0
        }
      });

      if (sendMsgRes.ecode === 0) {
        wx.navigateTo({
          url: `/pages/5-conversation/conversation?sender_id=${this.data.Student_id}&receiver_id=${responserId}`
        });
      } else {
        wx.showToast({ title: '消息发送失败', icon: 'none' });
      }
    } catch (err) {
      console.error('发送消息失败:', err);
      wx.showToast({ title: '发送消息请求失败', icon: 'none' });
    }
  }
});