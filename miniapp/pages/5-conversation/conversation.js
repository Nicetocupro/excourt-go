const { request } = require("../../utils/api");

Page({
    data: {
        inputValue: "",
        time: 0,
        chatList: [], // 存储聊天记录
        my_avatarUrl: "",
        friend_avatarUrl: "",
        sender_id: "",
        receiver_id: ""
    },

    onLoad(options) {
        this.setData({
            sender_id: options.sender_id,
            receiver_id: options.receiver_id
        });

        this.getmyUrl();
        this.getfriendUrl();
        this.getChatList();
    },

    onShow() {
        this.getmyUrl();
        this.getfriendUrl();
        this.getChatList();
    },

    publishMessage() {
        if (this.data.inputValue.trim() === "") {
            wx.showToast({ icon: "none", title: '不能发送空消息' });
            return;
        }

        const msg = {
            chat_id: `${this.data.sender_id}-${this.data.receiver_id}`,
            sender_id: this.data.sender_id,
            content: this.data.inputValue,
            content_type: 0, // 文本类型
        };

        // 使用通用 request 函数调用 SendMessage 接口
        request({
            urlPath: '/SendMessage',
            method: 'POST',
            data: {
                chat_id: msg.chat_id,
                sender_id: msg.sender_id,
                content: msg.content,
                content_type: msg.content_type
            }
        }).then(res => {
            if (res.ecode === 0) {
                let chatList = this.data.chatList;
                chatList.push(msg);
                this.setData({
                    chatList: chatList,
                    inputValue: ''
                });
                wx.showToast({ title: '发送成功' });
            } else {
                wx.showToast({ title: res.msg || '发送失败', icon: 'none' });
            }
        }).catch(err => {
            wx.showToast({ title: '请求失败', icon: 'none' });
            console.error("发送消息失败:", err);
        });
    },

    sendPhoto() {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sourceType: ['album', 'camera'],
            camera: 'back',
            success: (res) => {
                const tempFilePath = res.tempFiles[0].tempFilePath;
                wx.showLoading({ title: '正在上传图片', mask: true });
                this.uploadImage(tempFilePath);
            }
        });
    },

    uploadImage(fp) {
        // 文件上传暂未在 api-types.ts 中定义，保留原生 wx.uploadFile
        wx.uploadFile({
            filePath: fp,
            name: 'photo',
            url: 'http://123.60.86.239:8000/chat/sendphoto',
            formData: {
                Sender_id: this.data.sender_id,
                Receiver_id: this.data.receiver_id
            },
            success: (res) => {
                wx.hideLoading();
                console.log(res.data);
            },
            fail: (err) => {
                wx.hideLoading();
                wx.showToast({ title: '上传失败', icon: 'none' });
                console.error("上传图片失败:", err);
            }
        });
    },

    handleInput(e) {
        clearTimeout(this.data.time);
        const that = this;
        const timer = setTimeout(() => {
            that.getInputValue(e.detail.value);
        }, 200);
        this.setData({ time: timer });
    },

    getInputValue(value) {
        this.setData({ inputValue: value });
    },

    getChatList() {
        request({
            urlPath: '/GetChatMessages',
            method: 'POST',
            data: {
                chat_id: `${this.data.sender_id}-${this.data.receiver_id}`,
                page_number: 1,
                page_size: 50
            }
        }).then(res => {
            if (res.ecode === 0 && res.Data?.messages) {
                this.getUrl(res.Data.messages);
            } else {
                wx.showToast({ title: res.msg || '获取聊天记录失败', icon: 'none' });
            }
        }).catch(err => {
            wx.showToast({ title: '请求失败', icon: 'none' });
            console.error("获取聊天记录失败:", err);
        });
    },

    getUrl(chatList) {
        for (let i = 0; i < chatList.length; i++) {
            if (chatList[i].content_type === 0) {
                chatList[i].Message_type = 'text';
            } else if (chatList[i].content_type === 1) {
                chatList[i].Message_type = 'image';
                chatList[i].url = chatList[i].content; // 假设 content 是图片链接
            }
        }
        this.setData({ chatList });
    },

    getmyUrl() {
        wx.request({
            url: 'http://123.60.86.239:8000/upload/find_profile',
            method: 'POST',
            data: { student_id: this.data.sender_id + '.png' },
            success: (res) => {
                if (res.statusCode === 200) {
                    this.setData({ my_avatarUrl: res.data.imageUrl });
                }
            },
            fail: (err) => {
                console.error("获取头像失败:", err);
            }
        });
    },

    getfriendUrl() {
        wx.request({
            url: 'http://123.60.86.239:8000/upload/find_profile',
            method: 'POST',
            data: { student_id: this.data.receiver_id + '.png' },
            success: (res) => {
                if (res.statusCode === 200) {
                    this.setData({ friend_avatarUrl: res.data.imageUrl });
                }
            },
            fail: (err) => {
                console.error("获取好友头像失败:", err);
            }
        });
    }
});