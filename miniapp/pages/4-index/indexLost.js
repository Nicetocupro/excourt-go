const { request } = require('../../utils/api');

Page({
  data: {
    lostItems: [],
    searchQuery: '',
  },

  onLoad() {
    this.fetchLostItems();
  },

  async fetchLostItems() {
    try {
      const res = await request({
        urlPath: '/GetLostAndFound',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 50,
        },
      });

      if (res.ecode === 0 && res.Data?.items) {
        const items = res.Data.items.map(item => ({
          id: item.id,
          name: item.title,
          description: item.description,
          contact: item.contact_info,
          lostTime: item.created_at,
          lostLocation: '未知地点', // 假设没有位置字段，可后续补充
          image: item.image || '/images/default.png',
          losttime: this.formatDate(item.created_at),
          showOptions: false,
          claimed: false,
        }));

        this.setData({ lostItems: items });
        this.getUrl(); // 获取额外图片 URL（这部分不在 OpenAPI 中）
      } else {
        this.handleRequestError(res, '获取失物列表失败');
      }
    } catch (err) {
      this.handleRequestError(err, '获取失物数据失败');
    }
  },

  getUrl() {
    const list = [...this.data.lostItems];
    for (let i = 0; i < list.length; i++) {
      wx.request({
        url: 'http://123.60.86.239:8000/upload/find_lost',
        method: 'POST',
        data: { Lost_id: list[i].id },
        success: (res) => {
          list[i].image = res.data.imageUrl;
          this.setData({ lostItems: list });
        },
        fail: (err) => {
          this.handleRequestError(err, "Failed to fetch image URL");
        }
      });
    }
  },

  toggleOptions(e) {
    const id = e.currentTarget.dataset.id;
    const updatedItems = this.data.lostItems.map(item =>
      item.id === id ? { ...item, showOptions: !item.showOptions } : item
    );
    this.setData({ lostItems: updatedItems });
  },

  claimItem(e) {
    const id = e.currentTarget.dataset.id;
    const updatedItems = this.data.lostItems.map(item =>
      item.id === id ? { ...item, claimed: true, showOptions: false } : item
    );
    this.setData({ lostItems: updatedItems });
  },

  appealItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/4-misclaim/misclaim?lostId=${id}`,
    });
  },

  onSearchInput(event) {
    this.setData({ searchQuery: event.detail.value });
  },

  onSearch() {
    const query = this.data.searchQuery.toLowerCase();
    const filteredItems = this.data.lostItems.filter(item =>
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query)
    );
    this.setData({ lostItems: filteredItems });
  },

  navigateToClaim() {
    wx.navigateTo({ url: '/pages/4-claim/claim' });
  },

  navigateToAppeal() {
    wx.navigateTo({ url: '/pages/4-misclaim/misclaim' });
  },

  navigateToPublish() {
    wx.navigateTo({ url: '/pages/4-publishLost/publishLost' });
  },

  formatDate(dateTime) {
    const date = new Date(dateTime);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  handleRequestError(error, message) {
    console.error(message, error);
    wx.showToast({ title: message, icon: 'none' });
  }
});