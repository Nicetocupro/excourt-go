// pages/contact-list/contact-list.js
const { request } = require('../../utils/api');

Page({
  data: {
    account_id: 0,
    student_name: '',
    my_contacts: [], // 所有联系人
    filtered_contacts: [], // 搜索后显示的联系人
    searchQuery: '', // 搜索框输入
  },

  onLoad(options) {
    this.setData({
      account_id: Number(options.student_id),
      student_name: options.student_name,
    });
    this.getFriendList();
  },

  onShow() {
    this.getFriendList();
  },

  getFriendList() {
    request({
      urlPath: '/GetChatList', // 使用 OpenAPI 定义路径
      method: 'POST',
      data: {
        chatter_id: this.data.account_id, // 根据接口定义字段名调整
        page_number: 1,
        page_size: 100,
      },
    })
      .then((res) => {
        if (res.ecode === 0 && res.Data) {
          const contacts = res.Data.chats.map(chat => ({
            student_id: chat.chatter1_id === this.data.account_id
              ? chat.chatter2_id
              : chat.chatter1_id,
            name: chat.nickname || '未知用户', // 假设从 res.Data 获取昵称
            profileurl: ''
          }));
          this.setData({
            my_contacts: contacts,
            filtered_contacts: contacts
          });
          this.getUrl();
        } else {
          wx.showToast({
            title: res.msg || '获取联系人失败',
            icon: 'none'
          });
        }
      })
      .catch((err) => {
        console.error('获取联系人失败:', err);
        wx.showToast({
          title: '请求失败，请稍后再试',
          icon: 'none'
        });
      });
  },

  getUrl() {
    const cont = [...this.data.my_contacts];
    Promise.all(
      cont.map((item, index) =>
        request({
          urlPath: '/GetProfileUrl', // 假设存在一个用于获取头像的接口
          method: 'POST',
          data: {
            student_id: item.student_id
          }
        }).catch(() => null)
      )
    ).then((results) => {
      results.forEach((res, index) => {
        if (res?.ecode === 0 && res.Data?.profile_url) {
          cont[index].profileurl = res.Data.profile_url;
        }
      });
      this.setData({ my_contacts: cont, filtered_contacts: cont });
    });
  },

  startChat(e) {
    const index = e.currentTarget.dataset.index;
    const stuid = this.data.filtered_contacts[index].student_id;
    wx.navigateTo({
      url:
        '/pages/5-conversation/conversation?sender_id=' +
        this.data.account_id +
        '&receiver_id=' +
        stuid
    });
  },

  // 输入时实时过滤
  onSearchInput(e) {
    const query = e.detail.value.toLowerCase();
    this.setData({
      searchQuery: query,
      filtered_contacts: this.data.my_contacts.filter((friend) =>
        friend.name.toLowerCase().includes(query)
      )
    });
  },

  createChat() {
    wx.showModal({
      title: '创建聊天',
      placeholderText: '请输入学号',
      editable: true,
      success: (res) => {
        if (res.confirm && res.content.trim()) {
          const newStudentId = parseInt(res.content.trim(), 10);

          // 创建聊天会话
          request({
            urlPath: '/CreateChat',
            method: 'POST',
            data: {
              chatter1_id: this.data.account_id,
              chatter2_id: newStudentId
            }
          })
            .then((chatRes) => {
              if (chatRes.ecode === 0 && chatRes.Data?.status) {
                // 发送初始消息
                return request({
                  urlPath: '/SendMessage',
                  method: 'POST',
                  data: {
                    chat_id: chatRes.Data.chat_id, // 假设返回了 chat_id
                    sender_id: this.data.account_id,
                    content: '球友你好！',
                    content_type: 0
                  }
                });
              } else {
                throw new Error(chatRes.msg || '创建聊天失败');
              }
            })
            .then(() => {
              wx.showToast({
                title: '聊天添加成功！',
                icon: 'none'
              });
              wx.navigateTo({
                url:
                  '/pages/5-conversation/conversation?sender_id=' +
                  this.data.account_id +
                  '&receiver_id=' +
                  newStudentId
              });
            })
            .catch((err) => {
              console.error('创建聊天或发送消息失败:', err);
              wx.showToast({
                title: '操作失败：' + (err.message || '请稍后再试'),
                icon: 'none'
              });
            });
        }
      }
    });
  }
});