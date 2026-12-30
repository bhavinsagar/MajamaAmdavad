const LOGOS = {
  amazon: "/marketplaces/amazon-icon.png",
  flipkart: "/marketplaces/flipkart.png",
  meesho: "/marketplaces/meesho.png",
};

export default function MarketplaceButtons({ marketplaces = [] }) {
  if (!marketplaces.length) return null;

  return (
    <div className="marketplace-box">
      <p className="title">Also available on</p>
      <p>Prefer shopping on a marketplace? Find Majama Amdavad here too.</p>
      <div className="marketplace-list">
        {marketplaces.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img src={LOGOS[item.id]} alt={item.label} />
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

