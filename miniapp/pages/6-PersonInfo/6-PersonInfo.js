// pages/6-PersonInfo/6-PersonInfo.js
Page({
    data: {
      profileurl: '/images/default-avatar.png',
      nickname: '',
      phone: '',
      credit: 100,
      levelIndex: 0,
      levels: ["入门", "初级", "中级", "高级", "专业"]
    },
  
    onLoad() {
      this.loadUserProfile();
    },
  
    // 加载用户信息（示例，需要实现GetStudentProfile接口）
    async loadUserProfile() {
      wx.showLoading({ title: '加载中...', mask: true });
      
      try {
        const { request } = await import('../../utils/api');
        const res = await request({
          urlPath: '/GetStudentProfile', // 需要后端实现此接口
          method: 'GET'
        });
        
        if (res.ecode === 0) {
          this.updateProfileUI(res.Data);
        } else {
          wx.showToast({ title: res.msg || '加载失败', icon: 'none' });
        }
      } catch (err) {
        wx.showToast({ title: '网络错误', icon: 'none' });
      } finally {
        wx.hideLoading();
      }
    },
  
    // 更新UI数据
    updateProfileUI(profile) {
      this.setData({
        profileurl: profile.avatarUrl || this.data.profileurl,
        nickname: profile.nickname || '',
        phone: profile.phone || '',
        credit: profile.credit || 100,
        levelIndex: Math.max(0, this.data.levels.indexOf(profile.level || ''))
      });
    },
  
    // 修改头像（独立接口示例）
    async changeAvatar() {
      try {
        const res = await wx.chooseImage({
          count: 1,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera']
        });
        
        const { request } = await import('../../utils/api');
        const uploadRes = await request({
          urlPath: '/UploadAvatar', // 需要后端实现此接口
          method: 'POST',
          header: { 'Content-Type': 'multipart/form-data' },
          data: {
            file: res.tempFilePaths[0]
          }
        });
        
        if (uploadRes.ecode === 0) {
          this.setData({ profileurl: uploadRes.Data.newUrl });
          wx.showToast({ title: '头像更新成功', icon: 'success' });
        }
      } catch (err) {
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    },
  
    // 输入处理
    onNicknameInput: (e) => this.setData({ nickname: e.detail.value }),
    onPhoneInput: (e) => this.setData({ phone: e.detail.value }),
    onLevelChange: (e) => this.setData({ levelIndex: e.detail.value }),
  
    // 保存信息（使用已实现的UpdateStudentProfile接口）
    async saveUserInfo() {
      wx.showLoading({ title: '保存中...', mask: true });
      
      try {
        const { nickname, phone, levelIndex, levels } = this.data;
        const { request } = await import('../../utils/api');
        
        const res = await request({
          urlPath: '/UpdateStudentProfile',
          method: 'POST', // 根据接口定义使用POST
          data: {
            nickname,
            phone,
            // level: levels[levelIndex] // 根据实际接口决定是否包含
          }
        });
  
        if (res.ecode === 0) {
          wx.showToast({ title: '保存成功', icon: 'success' });
        } else {
          wx.showModal({
            title: '更新失败',
            content: res.msg || '未知错误',
            showCancel: false
          });
        }
      } catch (err) {
        wx.showModal({
          title: '网络错误',
          content: '无法连接到服务器',
          showCancel: false
        });
      } finally {
        wx.hideLoading();
      }
    }
  });