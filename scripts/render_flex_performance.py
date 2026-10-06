"""Redraw supplied FLEX results with exact data and deterministic typography.

Run with matplotlib and Pillow installed: python3 scripts/render_flex_performance.py
Data are transcribed from assets/FLEX-performance.png; original panels use
truncated y axes. Explicit limits remain visible in this version as well.
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
from matplotlib.ticker import MaxNLocator
from PIL import Image

root = Path(__file__).resolve().parents[1]
out = root / 'assets/project-refresh'
data = json.loads((out / 'flex-performance-data.json').read_text())
assert len(data['panels']) == 12 and len(data['series']) == 4
assert all(len(panel['values']) == 4 for panel in data['panels'])
colors = ['#c0cad6', '#869fb9', '#4da8b6', '#245cce']
ink = '#132b50'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 10, 'text.color': ink,
                     'axes.labelcolor': ink, 'xtick.color': '#46556a', 'ytick.color': '#68778b',
                     'axes.titleweight': 'medium', 'axes.linewidth': .7})
fig, axes = plt.subplots(2, 6, figsize=(21, 7.2), dpi=180, facecolor='white')
fig.subplots_adjust(left=.038, right=.994, bottom=.10, top=.80, wspace=.42, hspace=1.22)
for ax, panel in zip(axes.flat, data['panels']):
    ax.set_ylim(*panel['limits'])
    bars = ax.bar(range(4), panel['values'], width=.66, color=colors, zorder=3)
    ax.bar_label(bars, labels=[f'{v:.1f}' for v in panel['values']], padding=4, fontsize=10, fontweight='medium', color=ink)
    ax.set_xticks(range(4), data['series'], fontsize=10)
    ax.get_xticklabels()[-1].set_color(colors[-1])
    ax.get_xticklabels()[-1].set_fontweight('bold')
    ax.yaxis.set_major_locator(MaxNLocator(nbins=4, min_n_ticks=3))
    ax.grid(axis='y', color='#e3e9f0', linewidth=.6, zorder=0)
    ax.tick_params(axis='both', length=0, pad=6)
    ax.spines[['top', 'right']].set_visible(False)
    ax.spines[['left', 'bottom']].set_color('#bfccd8')
    title = panel['dataset'] + '\n' + panel['model']
    ax.set_title(title, fontsize=10.5, linespacing=1.65, pad=13, color=ink)
for ax in [axes[0,0], axes[1,0]]:
    ax.set_ylabel('Accuracy (%)', fontsize=10, labelpad=7)
axes[1,3].set_ylabel('Spearman’s ρ (%)', fontsize=10, labelpad=7)
fig.text(.038, .94, 'Mathematics', fontsize=19, fontweight='bold', color=ink)
fig.text(.038, .46, 'Chemistry', fontsize=19, fontweight='bold', color=ink)
fig.text(axes[1,3].get_position().x0, .46, 'Biology', fontsize=19, fontweight='bold', color=ink)
fig.legend(handles=[Patch(color=c,label=s) for c,s in zip(colors,data['series'])], loc='upper right',
           bbox_to_anchor=(.994,.972), ncol=4, frameon=False, fontsize=12, handlelength=1.5, columnspacing=2)
png = out / 'FLEX-performance-verified-v2.png'
fig.savefig(png, facecolor='white')
plt.close(fig)
image = Image.open(png)
image.save(out / 'FLEX-performance-verified-v2.webp', 'WEBP', quality=96, method=6)
print('Rendered 12 panels / 48 exact values:', image.size)
