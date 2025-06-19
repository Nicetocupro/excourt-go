const { request } = require('../../utils/api');

Page({
  data: {
    Student_id: '',
    exCourtRequests: [],
  },

  onLoad() {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        this.setData({ Student_id: res.data });
        this.loadExCourtRequests();
      },
      fail: () => {
        wx.showToast({
          title: '未登录或学号未找到',
          icon: 'none'
        });
      }
    });
  },

  async loadExCourtRequests() {
    if (!this.data.Student_id) {
      wx.showToast({ title: '用户ID不存在', icon: 'none' });
      return;
    }

    try {
      const res = await request({
        urlPath: '/ListCourtRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: true,
          status: ['Pending']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const requests = res.Data.requests.map(item => {
          let statusColor = '#FFFFFF';
          if (item.status === 'Accepted') statusColor = '#D4EDDA';
          else if (item.status === 'Rejected') statusColor = '#F8D7DA';
          else if (item.status === 'Pending') statusColor = '#FFF3CD';

          return {
            exchange_uploader_court_id: item.from_court_id,
            exchange_responser_court_id: item.ex_court_id,
            exchange_responser_id: item.from_stu_id,
            Student_name: '', // 需要后端提供名字字段
            Student_credit: '', // 需要后端提供信用分字段
            statusColor,
            showOptions: false
          };
        });

        this.setData({ exCourtRequests: requests });
      } else {
        wx.showToast({ title: res.msg || '没有找到换场申请记录', icon: 'none' });
      }
    } catch (err) {
      console.error('请求失败:', err);
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
    }
  },

  toggleOptions(e) {
    const id = e.currentTarget.dataset.exchange_uploader_court_id;
    const resId = e.currentTarget.dataset.exchange_responser_court_id;

    const updatedRequests = this.data.exCourtRequests.map(item => {
      if (
        item.exchange_uploader_court_id === id &&
        item.exchange_responser_court_id === resId
      ) {
        return { ...item, showOptions: !item.showOptions };
      }
      return item;
    });

    this.setData({ exCourtRequests: updatedRequests });
  },

  async acceptRequest(e) {
    const {
      exchange_uploader_court_id,
      exchange_responser_court_id,
      exchange_responser_id
    } = e.currentTarget.dataset;

    try {
      const res = await request({
        urlPath: '/RespondExCourtRequest',
        method: 'POST',
        data: {
          excourt_request_id: `${exchange_uploader_court_id}-${exchange_responser_court_id}`, // 模拟 request_id
          accept: true
        }
      });

      if (res.ecode === 0) {
        wx.showToast({ title: '已同意申请', icon: 'success' });
        this.loadExCourtRequests();
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('同意失败:', err);
      wx.showToast({ title: '操作失败，请稍后再试', icon: 'none' });
    }
  },

  async rejectRequest(e) {
    const {
      exchange_uploader_court_id,
      exchange_responser_court_id,
      exchange_responser_id
    } = e.currentTarget.dataset;

    try {
      const res = await request({
        urlPath: '/RespondExCourtRequest',
        method: 'POST',
        data: {
          excourt_request_id: `${exchange_uploader_court_id}-${exchange_responser_court_id}`, // 模拟 request_id
          accept: false
        }
      });

      if (res.ecode === 0) {
        wx.showToast({ title: '已拒绝申请', icon: 'success' });
        this.loadExCourtRequests();
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' });
      }
    } catch (err) {
      console.error('拒绝失败:', err);
      wx.showToast({ title: '操作失败，请稍后再试', icon: 'none' });
    }
  },

  async goToChat(e) {
    const {
      exchange_responser_id
    } = e.currentTarget.dataset;

    try {
      // 创建聊天会话
      const createRes = await request({
        urlPath: '/CreateChat',
        method: 'POST',
        data: {
          chatter1_id: this.data.Student_id,
          chatter2_id: exchange_responser_id
        }
      });

      if (createRes.ecode === 0 && createRes.Data?.status) {
        // 发送初始消息
        const sendRes = await request({
          urlPath: '/SendMessage',
          method: 'POST',
          data: {
            chat_id: `${this.data.Student_id}-${exchange_responser_id}`,
            sender_id: this.data.Student_id,
            content: `你好！听说你想用场地${e.currentTarget.dataset.exchange_responser_court_id}交换我的${e.currentTarget.dataset.exchange_uploader_court_id}？`,
            content_type: 0
          }
        });

        if (sendRes.ecode === 0 && sendRes.Data?.status) {
          wx.navigateTo({
            url: `/pages/5-conversation/conversation?sender_id=${this.data.Student_id}&receiver_id=${exchange_responser_id}`
          });
        } else {
          wx.showToast({ title: '消息发送失败', icon: 'none' });
        }
      } else {
        wx.showToast({ title: '无法创建聊天', icon: 'none' });
      }
    } catch (err) {
      console.error('发送消息失败:', err);
      wx.showToast({ title: '发送消息请求失败', icon: 'none' });
    }
  }
});