const SkeletonLoader = ({ type = "card", count = 1, className = "" }) => {
  const renderSkeleton = () => {
    switch (type) {
      case "card":
        return (
          <div
            className={`glass-card flex flex-col overflow-hidden rounded-3xl animate-pulse ${className}`}
          >
            <div className="min-h-[8rem] w-full flex-1 bg-[#EADBC8]/55" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-1/3 rounded-full bg-[#EADBC8]/60" />
              <div className="h-4 w-4/5 rounded-full bg-[#EADBC8]/75" />
              <div className="h-3.5 w-2/3 rounded-full bg-[#E7D3BC]/55" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-5 w-1/3 rounded-full bg-[#EADBC8]/75" />
                <div className="h-9 w-9 rounded-full bg-[#EADBC8]/70" />
              </div>
            </div>
          </div>
        );

      case "list":
        return (
          <div
            className={`glass-card rounded-3xl p-4 animate-pulse ${className}`}
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 rounded-2xl bg-[#EADBC8]/60" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-3/4 rounded-full bg-[#EADBC8]/70" />
                <div className="h-3.5 w-1/2 rounded-full bg-[#E7D3BC]/55" />
              </div>
            </div>
          </div>
        );

      case "table":
        return (
          <div
            className={`glass-card overflow-hidden rounded-3xl animate-pulse ${className}`}
          >
            <div className="h-12 bg-[#EADBC8]/55" />
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-16 border-t border-[#1C1410]/[0.06] bg-white/40"
              />
            ))}
          </div>
        );

      default:
        return (
          <div
            className={`h-4 rounded-full bg-[#EADBC8]/65 animate-pulse ${className}`}
          />
        );
    }
  };

  if (count <= 1) {
    return renderSkeleton();
  }

  return (
    <div className="space-y-4">
      {[...Array(count)].map((_, i) => (
        <div key={i}>{renderSkeleton()}</div>
      ))}
    </div>
  );
};

export default SkeletonLoader;
