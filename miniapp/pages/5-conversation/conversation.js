// pages/chat/chat.js
Page({
    data: {
      inputValue: "",
      chatList: [],
      my_avatarUrl: "",
      friend_avatarUrl: "",
      sender_id: "",
      receiver_id: "",
      loading: false
    },
  
    async onLoad(options) {
      this.setData({ 
        sender_id: options.sender_id,
        receiver_id: options.receiver_id
      });
  
      await Promise.all([
        this.fetchAvatars(),
        this.fetchChatMessages()
      ]);
    },
  
    async onShow() {
      await this.fetchChatMessages();
    },
  
    // 统一获取头像
    async fetchAvatars() {
      try {
        const { request } = await import('../../utils/api');
        const [myRes, friendRes] = await Promise.all([
          request({
            urlPath: '/GetUserProfile',
            method: 'POST',
            data: { student_id: this.data.sender_id }
          }),
          request({
            urlPath: '/GetUserProfile',
            method: 'POST',
            data: { student_id: this.data.receiver_id }
          })
        ]);
  
        this.setData({
          my_avatarUrl: myRes.Data?.avatarUrl || '/images/default-avatar.png',
          friend_avatarUrl: friendRes.Data?.avatarUrl || '/images/default-avatar.png'
        });
      } catch (err) {
        console.error("获取头像失败:", err);
      }
    },
  
    // 获取聊天记录
    async fetchChatMessages() {
      this.setData({ loading: true });
      
      try {
        const { request } = await import('../../utils/api');
        const res = await request({
          urlPath: '/GetChatMessages',
          method: 'POST',
          data: {
            chat_id: `${this.data.sender_id}-${this.data.receiver_id}`,
            page_number: 1,
            page_size: 50
          }
        });
  
        if (res.ecode === 0) {
          this.processMessages(res.Data?.messages || []);
        }
      } catch (err) {
        wx.showToast({ title: '获取消息失败', icon: 'none' });
        console.error("获取聊天记录失败:", err);
      } finally {
        this.setData({ loading: false });
      }
    },
  
    // 处理消息数据
    processMessages(messages) {
      const processed = messages.map(msg => ({
        ...msg,
        Message_type: msg.content_type === 0 ? 'text' : 'image',
        url: msg.content_type === 1 ? msg.content : undefined
      }));
      this.setData({ chatList: processed });
    },
  
    // 输入处理
    handleInput: debounce(function(e) {
      this.setData({ inputValue: e.detail.value });
    }, 200),
  
    // 发送文本消息
    async publishMessage() {
      const { inputValue, sender_id, receiver_id } = this.data;
      if (!inputValue.trim()) {
        wx.showToast({ icon: "none", title: '消息不能为空' });
        return;
      }
  
      try {
        const { request } = await import('../../utils/api');
        const res = await request({
          urlPath: '/SendMessage',
          method: 'POST',
          data: {
            chat_id: `${sender_id}-${receiver_id}`,
            sender_id,
            content: inputValue,
            content_type: 0
          }
        });
  
        if (res.ecode === 0) {
          this.setData({ inputValue: '' });
          await this.fetchChatMessages(); // 刷新消息列表
        }
      } catch (err) {
        wx.showToast({ title: '发送失败', icon: 'none' });
        console.error("发送消息失败:", err);
      }
    },
  
    // 发送图片
    async sendPhoto() {
      try {
        const [mediaRes] = await wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera']
        });
  
        wx.showLoading({ title: '上传中...', mask: true });
        const { request } = await import('../../utils/api');
        
        const uploadRes = await request({
          urlPath: '/UploadChatImage',
          method: 'POST',
          header: { 'Content-Type': 'multipart/form-data' },
          data: {
            file: mediaRes.tempFilePath,
            sender_id: this.data.sender_id,
            receiver_id: this.data.receiver_id
          }
        });
  
        if (uploadRes.ecode === 0) {
          await this.fetchChatMessages(); // 刷新消息列表
        }
      } catch (err) {
        wx.showToast({ title: '上传失败', icon: 'none' });
        console.error("图片上传失败:", err);
      } finally {
        wx.hideLoading();
      }
    }
  });
  
  // 防抖函数
  function debounce(fn, delay) {
    let timer = null;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }