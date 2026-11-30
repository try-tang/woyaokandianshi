#!/usr/bin/awk -f
# 修正 transform 的插入位置：
#   </JwPlayPageShell> 应位于 PlayInfoPanel 之后的那层 </div> 之后，
#   而不是放在三个 createPortal 弹层之后（那些弹层属于顶层节点）。
#
#   - 丢掉放错位置的闭合（紧跟 "      )}" 且下一行是 </PageLayout> 的那处）
#   - 在 "      </div>" 之后、紧跟 BackToTopButton 的位置插入闭合

BEGIN { inserted = 0 }

{ L[NR] = $0 }
END {
  total = NR
  for (i = 1; i <= total; i++) {
    drop[i] = 0
    if (L[i] == "        </JwPlayPageShell>" && L[i + 1] == "      </PageLayout>") drop[i] = 1
  }
  for (i = 1; i <= total; i++) {
    if (drop[i]) continue
    print L[i]
    if (!inserted && L[i] == "      </div>" && index(L[i + 1], "<BackToTopButton") > 0) {
      print "        </JwPlayPageShell>"
      inserted = 1
    }
  }
}
