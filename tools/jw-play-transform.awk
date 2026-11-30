#!/usr/bin/awk -f
# 把 play/page.tsx 的主态改造成目标站 #play-modal 形态
#  1) 主态外层 <PageLayout activePath='/play'> → 同缩进打印 + 打开 JwPlayPageShell
#  2) 外层容器 div → 只保留结构需要的 div
#  3) 主态结束：PageLayout 之前插入组件闭合
#
# 注意：只在「主态」生效（error 分支/加载态分支不动），用 inMain 开关控制。

/^  return \($/ { retLine = NR }
/^      <PageLayout activePath='\/play'>$/ {
  # 只有紧接着 return ( 之后的那个才是主态起点
  if (NR == retLine + 2) {
    inMain = 1
    print "        <JwPlayPageShell"
    print "          title={videoTitle}"
    print "          year={videoYear}"
    print "          cover={videoCover}"
    print "          currentSource={currentSource}"
    print "          currentId={currentId}"
    print "          doubanId={videoDoubanId}"
    print "          totalEpisodes={totalEpisodes}"
    print "          currentEpisodeIndex={currentEpisodeIndex}"
    print "          episodeTitles={detail?.episodes_titles || []}"
    print "          availableSources={availableSources}"
    print "          onSourceChange={handleSourceChange}"
    print "          onEpisodeChange={handleEpisodeChange}"
    print "          artRef={artRef}"
    print "          expanded={false}"
    print "          onToggleFullscreen={() => artPlayerRef.current?.fullscreenWeb}"
    print "          onClose={() => router.back()}"
    print "          isLoading={isVideoLoading}"
    print "          loadingMessage={loadingMessage}"
    print "        >"
    next
  }
  print
  next
}

inMain == 1 && /^      <div className='flex flex-col gap-3 py-4 px-5 lg:px-\[3rem\] 2xl:px-20 pb-40 md:pb-safe-bottom'>$/ {
  print "        <div className='play-body'>"
  next
}

inMain == 1 && /^      <\/PageLayout>$/ {
  print "        </JwPlayPageShell>"
  print
  inMain = 0
  next
}

{ print }
