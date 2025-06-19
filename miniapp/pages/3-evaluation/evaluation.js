// pages/evaluation/evaluation.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    studentId: '', // 当前评价的队员学号
    score: 0, // 用户评分
    feedback: '' // 用户输入的评价内容
  },

  onLoad: function (options) {
    this.setData({
      studentId: options.studentId // 从上一个页面获取学号
    });
  },

  // 更新评分
  updateScore: function (e) {
    this.setData({
      score: e.detail.value
    });
  },

  // 更新评价内容
  updateFeedback: function (e) {
    this.setData({
      feedback: e.detail.value
    });
  },

  // 提交评价
  submitEvaluation: async function () {
    const { studentId, score, feedback } = this.data;

    if (score < 1 || score > 5) {
      wx.showToast({
        title: '评分必须在1到5之间',
        icon: 'none'
      });
      return;
    }

    wx.showToast({
      title: '提交中...',
      icon: 'loading',
      duration: 1000
    });

    try {
      // 假设后端接口路径为 `/SubmitEvaluation`
      const res = await request({
        urlPath: '/SubmitEvaluation', // 假设接口存在
        method: 'POST',
        data: {
          student_id: studentId,
          score: score,
          feedback: feedback
        }
      });

      if (res.ecode === 0) {
        wx.showToast({
          title: '评价提交成功',
          icon: 'success'
        });

        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      } else {
        wx.showToast({
          title: res.msg || '提交失败，请重试',
          icon: 'none'
        });
      }
    } catch (err) {
      wx.showToast({
        title: '网络异常，请稍后再试',
        icon: 'none'
      });
      console.error("评价提交失败:", err);
    }
  }
});