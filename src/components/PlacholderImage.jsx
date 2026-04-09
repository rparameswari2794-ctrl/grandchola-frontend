function PlaceholderImage({ name, width = 300, height = 200 }) {
  const getRandomColor = () => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const firstLetter = name?.charAt(0) || '🍕';
  
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={width} height={height} fill={getRandomColor()} />
      <text 
        x="50%" 
        y="50%" 
        textAnchor="middle" 
        dy=".3em" 
        fill="white" 
        fontSize={height * 0.15}
        fontFamily="Arial, sans-serif"
      >
        {firstLetter}
      </text>
      <text 
        x="50%" 
        y="70%" 
        textAnchor="middle" 
        fill="white" 
        fontSize={height * 0.08}
        fontFamily="Arial, sans-serif"
      >
        {name?.substring(0, 20) || 'Food Item'}
      </text>
    </svg>
  );
}

export default PlaceholderImage;