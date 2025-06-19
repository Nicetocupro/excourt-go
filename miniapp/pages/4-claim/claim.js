// pages/4-claim/claim.js
const { request } = require('../../utils/api');

Page({
  data: {
    lostItems: [], // 失物列表
    selectedItem: null, // 选中的物品
    reason: '', // 认领理由
    student_id: '' // 存储用户学号
  },

  onLoad() {
    this.initData();
  },

  async initData() {
    try {
      const res = await wx.getStorageSync({ key: 'student_id' });
      if (!res.data) {
        wx.showToast({ title: '未登录', icon: 'none' });
        return;
      }

      this.setData({ student_id: res.data });

      // 获取所有失物招领信息
      const lostItemsRes = await request({
        urlPath: '/GetLostAndFound',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100
        }
      });

      if (lostItemsRes.ecode === 0 && lostItemsRes.Data && lostItemsRes.Data.items) {
        this.setData({ lostItems: lostItemsRes.Data.items });
      } else {
        wx.showToast({ title: '获取失物信息失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '网络错误，请稍后再试', icon: 'none' });
      console.error("初始化失物数据失败:", err);
    }
  },

  selectItem(e) {
    const index = e.currentTarget.dataset.index;
    const selectedItem = this.data.lostItems[index];
    this.setData({ selectedItem });
  },

  onInputChange(e) {
    this.setData({
      reason: e.detail.value
    });
  },

  async submitClaim() {
    const { selectedItem, reason, student_id } = this.data;

    if (!selectedItem) {
      wx.showToast({
        title: '请选择要认领的物品',
        icon: 'none'
      });
      return;
    }

    if (!reason) {
      wx.showToast({
        title: '请填写认领理由',
        icon: 'none'
      });
      return;
    }

    // ⚠️ 注意：此处需要后端提供 “认领” 接口，比如：
    // POST /SubmitClaimRequest
    // 示例请求体结构：
    // {
    //   "claimer_id": string,
    //   "lost_and_found_id": string,
    //   "reason": string
    // }

    wx.showToast({ title: '接口尚未实现，请先与后端确认是否有“认领”接口', icon: 'none' });
    return;

    // 示例伪代码（假设存在该接口）
    /*
    try {
      const claimRes = await request({
        urlPath: '/SubmitClaimRequest',
        method: 'POST',
        data: {
          claimer_id: student_id,
          lost_and_found_id: selectedItem.id,
          reason: reason
        }
      });

      if (claimRes.ecode === 0) {
        wx.showToast({ title: '认领请求已提交', icon: 'success' });
        this.setData({ reason: '', selectedItem: null });
      } else {
        wx.showToast({ title: '提交失败，请重试', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '网络错误，请稍后再试', icon: 'none' });
      console.error("提交认领请求失败:", err);
    }
    */
  }
});