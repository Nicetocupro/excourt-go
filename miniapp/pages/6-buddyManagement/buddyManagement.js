const { request } = require('../../utils/api.js');

Page({
  data: {
    friends: [],
    searchId: '',
    student_id: '', // 当前用户学号，实际应用中从登录接口获取
  },

  onLoad() {
    wx.getStorage({
      key: 'student_id',
      success: (res) => {
        console.log('获取到学号:', res.data);
        this.setData({ student_id: res.data });
        this.getFriends();
      },
      fail: () => {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      }
    });
  },

  // 输入学号
  onInput(e) {
    this.setData({ searchId: e.detail.value });
  },

  // 获取好友列表
  async getFriends() {
    wx.showLoading({ title: '加载中...' });

    try {
      const res = await request({
        urlPath: '/GetFriendList', // 假设路径为 /GetFriendList，若不存在请告知我添加
        method: 'POST',
        data: {
          student_id: this.data.student_id,
        },
      });

      wx.hideLoading();

      if (res.ecode === 0 && res.Data) {
        this.setData({ friends: res.Data.friends });
      } else {
        wx.showToast({
          title: res.msg || '获取好友失败',
          icon: 'none',
        });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
      console.error('获取好友列表失败:', err);
    }
  },

  // 添加好友
  async addFriend() {
    const { student_id, searchId } = this.data;

    if (!searchId) {
      wx.showToast({ title: '请输入好友学号', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '添加中...' });

    try {
      // 检查对方是否是有效学生
      const checkRes = await request({
        urlPath: '/CheckStudentExist', // 假设路径为 /CheckStudentExist，若不存在请告知我添加
        method: 'POST',
        data: {
          search_id: searchId,
        },
      });

      if (checkRes.ecode !== 0) {
        wx.showToast({ title: '学生不存在，请检查学号', icon: 'none' });
        wx.hideLoading();
        return;
      }

      // 添加好友
      const addRes = await request({
        urlPath: '/AddFriend', // 假设路径为 /AddFriend，若不存在请告知我添加
        method: 'POST',
        data: {
          my_id: student_id,
          friend_id: searchId,
        },
      });

      wx.hideLoading();

      if (addRes.ecode === 0) {
        wx.showToast({ title: '添加好友成功', icon: 'success' });
        this.setData({ searchId: '' });
        this.getFriends();
      } else {
        wx.showToast({ title: addRes.msg || '添加失败', icon: 'none' });
      }
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '网络错误', icon: 'none' });
      console.error('添加好友失败:', err);
    }
  },

  // 删除好友
  deleteFriend(e) {
    const { student_id } = this.data;
    const friend_id = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除该好友吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });

          try {
            const delRes = await request({
              urlPath: '/DeleteFriend', // 假设路径为 /DeleteFriend，若不存在请告知我添加
              method: 'POST',
              data: {
                my_id: student_id,
                friend_id,
              },
            });

            wx.hideLoading();

            if (delRes.ecode === 0) {
              wx.showToast({ title: '删除好友成功', icon: 'success' });
              this.getFriends();
            } else {
              wx.showToast({ title: delRes.msg || '删除失败', icon: 'none' });
            }
          } catch (err) {
            wx.hideLoading();
            wx.showToast({ title: '网络错误', icon: 'none' });
            console.error('删除好友失败:', err);
          }
        }
      },
    });
  },

  // 点击好友跳转到聊天页面
  goToConversation(e) {
    const receiverId = e.currentTarget.dataset.id; // 获取好友的学号
    const receiverName = e.currentTarget.dataset.name; // 获取好友昵称（可选）
    wx.navigateTo({
      url: `/pages/5-conversation/conversation?sender_id=${this.data.student_id}&receiver_id=${receiverId}&receiver_name=${receiverName}`,
    });
  },
});